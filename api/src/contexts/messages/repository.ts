import type { Database } from "bun:sqlite";
import type { Cursor } from "../../shared/http/cursor.ts";
import { orderedPair } from "../../shared/people.ts";

export interface ConversationRow {
  id: number;
  isGroup: number;
  name: string | null;
  unreadCount: number;
  /** null until the first message. */
  lastMessageId: number | null;
  /** Hidden up to this message. */
  hiddenMessageId: number;
}
export interface MemberRow {
  conversationId: number;
  userId: number;
  lastReadId: number;
}
export interface MessageRow {
  id: number;
  conversationId: number;
  senderId: number;
  text: string;
  /** Only for pictures. */
  mediaUrl: string | null;
  mediaId: number | null;
  createdAt: number;
}

const CONVERSATION = `
  SELECT c.id, c.direct_key IS NULL AS isGroup, c.name,
    (SELECT max(id) FROM messages WHERE conversation_id = c.id) AS lastMessageId,
    (SELECT count(*) FROM messages x
      WHERE x.conversation_id = c.id AND x.id > me.last_read_message_id AND x.sender_id <> me.user_id) AS unreadCount,
    me.hidden_message_id AS hiddenMessageId
  FROM conversation_members me JOIN conversations c ON c.id = me.conversation_id
  WHERE me.user_id = $viewer`;
const MESSAGE = `
  SELECT id, conversation_id AS conversationId, sender_id AS senderId, text, media_url AS mediaUrl, media_id AS mediaId, created_at AS createdAt FROM messages`;

export const createMessageRepository = (db: Database) => ({
  userExists: (id: number): boolean => db.query("SELECT 1 FROM users WHERE id = ?").get(id) !== null,
  /** The chat between two people, created when they have none yet. */
  openDirect: db.transaction((a: number, b: number, now: number): number => {
    const key = orderedPair(a, b).join(":");
    const created = db.query<{ id: number }, [string, number]>(
      "INSERT INTO conversations (direct_key, created_at) VALUES (?, ?) ON CONFLICT (direct_key) DO NOTHING RETURNING id",
    ).get(key, now);
    if (!created) return db.query<{ id: number }, [string]>("SELECT id FROM conversations WHERE direct_key = ?").get(key)!.id;
    db.query("INSERT INTO conversation_members (conversation_id, user_id) VALUES ($id, $a), ($id, $b)").run({ id: created.id, a, b });
    return created.id;
  }),

  /** Which of these people are friends of this one. */
  friendsAmong: (userId: number, ids: number[]): number[] =>
    db.query<{ id: number }, [number, string]>("SELECT friend_id AS id FROM friends WHERE user_id = ? AND friend_id IN (SELECT value FROM json_each(?))")
      .all(userId, JSON.stringify(ids)).map((r) => r.id),
  openGroup: db.transaction((memberIds: number[], name: string | null, now: number): number => {
    const { id } = db.query<{ id: number }, [string | null, number]>("INSERT INTO conversations (name, created_at) VALUES (?, ?) RETURNING id").get(name, now)!;
    db.query("INSERT INTO conversation_members (conversation_id, user_id) SELECT ?, value FROM json_each(?)").run(id, JSON.stringify(memberIds));
    return id;
  }),

  isMember: (viewer: number, id: number): boolean =>
    db.query("SELECT 1 FROM conversation_members WHERE conversation_id = ? AND user_id = ?").get(id, viewer) !== null,
  find: (viewer: number, id: number): ConversationRow | null =>
    db.query<ConversationRow, Record<string, number>>(`${CONVERSATION} AND c.id = $id`).get({ viewer, id }),
  /** Only conversations that have messages and are not hidden, latest first. */
  list: (viewer: number, cursor: Cursor | null, limit: number): (ConversationRow & { lastMessageAt: number })[] =>
    db.query<ConversationRow & { lastMessageAt: number }, Record<string, number>>(`
      SELECT x.*, m.created_at AS lastMessageAt FROM (${CONVERSATION}) x JOIN messages m ON m.id = x.lastMessageId
      WHERE x.lastMessageId > x.hiddenMessageId AND (m.created_at, m.id) < ($at, $id) ORDER BY m.created_at DESC, m.id DESC LIMIT $limit
    `).all({ viewer, limit, at: cursor?.at ?? Number.MAX_SAFE_INTEGER, id: cursor?.id ?? 0 }),
  /** Hides everything so far, or shows it again. */
  setHidden: (viewer: number, conversationId: number, isHidden: boolean): void => {
    db.query(`
      UPDATE conversation_members
      SET hidden_message_id = CASE WHEN $isHidden THEN coalesce((SELECT max(id) FROM messages WHERE conversation_id = $conversationId), 0) ELSE 0 END
      WHERE conversation_id = $conversationId AND user_id = $viewer
    `).run({ viewer, conversationId, isHidden: Number(isHidden) });
  },
  members: (conversationIds: number[]): MemberRow[] =>
    db.query<MemberRow, [string]>(`
      SELECT conversation_id AS conversationId, user_id AS userId, last_read_message_id AS lastReadId
      FROM conversation_members WHERE conversation_id IN (SELECT value FROM json_each(?))
    `).all(JSON.stringify(conversationIds)),

  messagesByIds: (ids: number[]): MessageRow[] =>
    db.query<MessageRow, [string]>(`${MESSAGE} WHERE id IN (SELECT value FROM json_each(?))`).all(JSON.stringify(ids)),
  /** Newest first. Ids grow with time inside one conversation. */
  messages: (conversationId: number, cursor: Cursor | null, limit: number): MessageRow[] =>
    db.query<MessageRow, [number, number, number]>(`${MESSAGE} WHERE conversation_id = ? AND id < ? ORDER BY id DESC LIMIT ?`)
      .all(conversationId, cursor?.id ?? Number.MAX_SAFE_INTEGER, limit),
  addMessage: ({ clientKey, ...m }: Omit<MessageRow, "id"> & { clientKey: string | null }): MessageRow => {
    const { id } = db.query<{ id: number }, Record<string, string | number | null>>(`
      INSERT INTO messages (conversation_id, sender_id, text, media_url, media_id, client_key, created_at)
      VALUES ($conversationId, $senderId, $text, $mediaUrl, $mediaId, $clientKey, $createdAt) RETURNING id
    `).get({ ...m, clientKey })!;
    return { id, ...m };
  },
  /** What this person already sent here with the same key. */
  findByClientKey: (conversationId: number, senderId: number, clientKey: string): MessageRow | null =>
    db.query<MessageRow, [number, number, string]>(`${MESSAGE} WHERE conversation_id = ? AND sender_id = ? AND client_key = ?`)
      .get(conversationId, senderId, clientKey),
  /** Returns whether there was anything new to read from someone else. */
  markRead: db.transaction((viewer: number, conversationId: number): boolean => {
    const hadUnread = db.query(`
      SELECT 1 FROM conversation_members me JOIN messages x ON x.conversation_id = me.conversation_id
      WHERE me.conversation_id = ? AND me.user_id = ? AND x.id > me.last_read_message_id AND x.sender_id <> me.user_id LIMIT 1
    `).get(conversationId, viewer) !== null;
    db.query(`
      UPDATE conversation_members
      SET last_read_message_id = coalesce((SELECT max(id) FROM messages WHERE conversation_id = $conversationId), 0)
      WHERE conversation_id = $conversationId AND user_id = $viewer
    `).run({ conversationId, viewer });
    return hadUnread;
  }),
});
export type MessageRepository = ReturnType<typeof createMessageRepository>;
