import type { Database } from "bun:sqlite";
import type { Conversation, MediaItem, MediaKind, Message, Page } from "rukun-contract";
import type { AppEvents } from "../../shared/app-events.ts";
import { toPage, type Cursor } from "../../shared/http/cursor.ts";
import { NotFound, ValidationFailed } from "../../shared/http/errors.ts";
import { findOwnMedia, loadMedia } from "../../shared/media.ts";
import { loadPeople } from "../../shared/people.ts";
import type { RealtimeHub } from "../../shared/realtime/hub.ts";
import { createReader } from "../../shared/validation.ts";
import type { Counts } from "../notifications/counts.ts";
import type { ConversationRow, MemberRow, MessageRepository, MessageRow } from "./repository.ts";

const MAX_LENGTH = 4000;
const TYPING_INTERVAL_MS = 1000;
const MAX_CLIENT_KEY = 100;
/** People besides the one who starts a group chat. */
const GROUP_CHAT = { min: 2, max: 20, name: 80 };
const MEDIA_KINDS: readonly MediaKind[] = ["image", "video", "audio", "file"];

/** Read once every member except the sender got that far. */
const toMessage = ({ mediaId, ...row }: MessageRow, members: MemberRow[], media: Map<number, MediaItem>): Message => ({
  ...row,
  media: (mediaId !== null && media.get(mediaId)) || null,
  createdAt: new Date(row.createdAt).toISOString(),
  isRead: members.every((m) => m.userId === row.senderId || m.lastReadId >= row.id),
});

interface Dependencies {
  db: Database;
  repository: MessageRepository;
  counts: Counts;
  events: AppEvents;
  realtime: RealtimeHub;
  now: () => number;
}

export const createMessageService = ({ db, repository, counts, events, realtime, now }: Dependencies) => {
  const mediaOf = (rows: MessageRow[]) => loadMedia(db, rows.flatMap((r) => r.mediaId ?? []));
  const toConversations = (viewerId: number, rows: ConversationRow[]): Conversation[] => {
    const members = Map.groupBy(repository.members(rows.map((r) => r.id)), (m) => m.conversationId);
    const lastMessages = new Map(repository.messagesByIds(rows.flatMap((r) => r.lastMessageId ?? [])).map((m) => [m.conversationId, m]));
    const media = mediaOf([...lastMessages.values()]);
    const people = loadPeople(db, [...members.values()].flat().map((m) => m.userId));
    return rows.map((row) => {
      const inside = members.get(row.id) ?? [];
      const others = inside.filter((m) => m.userId !== viewerId).map((m) => people.get(m.userId)!);
      const last = lastMessages.get(row.id);
      return {
        id: row.id, isGroup: Boolean(row.isGroup),
        title: row.name ?? others.map((p) => p.name).join(", "),
        others,
        lastMessage: last ? toMessage(last, inside, media) : null,
        unreadCount: row.unreadCount,
        isHidden: row.lastMessageId !== null && row.lastMessageId <= row.hiddenMessageId,
      };
    });
  };

  const requireMember = (viewerId: number, id: number): void => {
    if (!repository.isMember(viewerId, id)) throw new NotFound();
  };
  const find = (viewerId: number, id: number): Conversation => {
    const row = repository.find(viewerId, id);
    if (!row) throw new NotFound();
    return toConversations(viewerId, [row])[0];
  };
  const othersIn = (viewerId: number, id: number): number[] =>
    repository.members([id]).map((m) => m.userId).filter((userId) => userId !== viewerId);

  const markRead = (viewerId: number, id: number): void => {
    if (!repository.markRead(viewerId, id)) return;
    realtime.send(othersIn(viewerId, id), { type: "message.read", conversationId: id, readerId: viewerId });
    counts.push([viewerId]);
  };

  /** Last relayed typing signal per person and chat, oldest first. */
  const typing = new Map<string, number>();

  return {
    find, markRead: (viewerId: number, id: number): void => {
      requireMember(viewerId, id);
      markRead(viewerId, id);
    },
    setHidden: (viewerId: number, id: number, isHidden: boolean): void => {
      requireMember(viewerId, id);
      repository.setHidden(viewerId, id, isHidden);
      counts.push([viewerId]);
    },
    list: (viewerId: number, cursor: Cursor | null, limit: number): Page<Conversation> =>
      toPage(
        repository.list(viewerId, cursor, limit + 1), limit,
        (r) => ({ at: r.lastMessageAt, id: r.lastMessageId! }),
        (rows) => toConversations(viewerId, rows),
      ),
    /** Only with friends, so that nobody is pulled into a chat by strangers. */
    openGroup: (viewerId: number, body: Record<string, unknown>): Conversation => {
      const input = createReader(body);
      const name = input.text("name", { max: GROUP_CHAT.name, optional: true });
      const others = input.ids("userIds", GROUP_CHAT.max).filter((id) => id !== viewerId);
      if (others.length < GROUP_CHAT.min) input.fail("userIds", others.length ? "too_short" : "required");
      else if (repository.friendsAmong(viewerId, others).length !== others.length) input.fail("userIds", "invalid");
      input.done();
      // Without a name, everybody sees the names of the others.
      return find(viewerId, repository.openGroup([viewerId, ...others], name || null, now()));
    },
    openWith: (viewerId: number, body: Record<string, unknown>): Conversation => {
      const input = createReader(body);
      const userId = input.id("userId");
      if (userId === null) input.fail("userId", "required");
      if (userId === viewerId) input.fail("userId", "invalid");
      input.done();
      if (!repository.userExists(userId!)) throw new NotFound();
      return find(viewerId, repository.openDirect(viewerId, userId!, now()));
    },

    messages: (viewerId: number, id: number, cursor: Cursor | null, limit: number): Page<Message> => {
      requireMember(viewerId, id);
      const members = repository.members([id]);
      return toPage(
        repository.messages(id, cursor, limit + 1), limit,
        (r) => ({ at: r.createdAt, id: r.id }),
        (rows) => {
          const media = mediaOf(rows);
          return rows.map((r) => toMessage(r, members, media));
        },
      );
    },
    send: (viewerId: number, id: number, body: Record<string, unknown>): Message => {
      requireMember(viewerId, id);
      const input = createReader(body);
      const clientKey = input.text("clientKey", { max: MAX_CLIENT_KEY, optional: true }) || null;
      if (body.clientKey != null && !clientKey) input.fail("clientKey", "invalid");
      const mediaId = input.id("mediaId");
      const text = input.text("text", { max: MAX_LENGTH, optional: body.mediaId != null });
      input.done();
      // The first answer got lost on the way. Everyone else already has the message.
      const earlier = clientKey && repository.findByClientKey(id, viewerId, clientKey);
      if (earlier) return toMessage(earlier, repository.members([id]), mediaOf([earlier]));
      const media = mediaId === null ? null : findOwnMedia(db, viewerId, mediaId, MEDIA_KINDS);
      if (mediaId !== null && !media) throw new ValidationFailed({ mediaId: "invalid" });

      const row = repository.addMessage({
        conversationId: id, senderId: viewerId, text, mediaId, clientKey, createdAt: now(),
        mediaUrl: media?.kind === "image" ? media.url : null,
      });
      const members = repository.members([id]);
      const receiverIds = members.map((m) => m.userId).filter((userId) => userId !== viewerId);
      const message = toMessage(row, members, mediaOf([row]));
      realtime.send(members.map((m) => m.userId), { type: "message.new", message });
      markRead(viewerId, id);
      counts.push(receiverIds);
      events.emit({ type: "message.sent", senderId: viewerId, conversationId: id, messageId: row.id, receiverIds });
      return message;
    },

    /** Passes "is typing" on to the others, at most once a second. Ignored for conversations of other people. */
    typing: (viewerId: number, id: number): void => {
      const time = now();
      for (const [key, at] of typing) {
        if (time - at < TYPING_INTERVAL_MS) break;
        typing.delete(key);
      }
      const key = `${viewerId}:${id}`;
      if (typing.has(key) || !repository.isMember(viewerId, id)) return;
      typing.set(key, time);
      realtime.send(othersIn(viewerId, id), { type: "message.typing", conversationId: id, userId: viewerId });
    },
  };
};
export type MessageService = ReturnType<typeof createMessageService>;
