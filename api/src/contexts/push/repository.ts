import type { Database } from "bun:sqlite";
import type { Language, MediaKind } from "rukun-contract";
import { DEFAULT_LANGUAGE } from "./content.ts";

export interface Subscription {
  id: number;
  userId: number;
  endpoint: string;
  /** base64url, as sent by the browser. */
  p256dh: string;
  auth: string;
  language: Language;
}
export interface NewSubscription extends Omit<Subscription, "id" | "language"> {
  /** null when the browser replaced the subscription by itself: then it stays what this session had, or else English. */
  language: Language | null;
  sessionHash: string;
}
/** A message as its receivers may see it. */
export interface PushedMessage {
  conversationId: number;
  isGroup: number;
  groupName: string | null;
  senderName: string;
  senderAvatar: string;
  text: string;
  kind: MediaKind | null;
  fileName: string | null;
}

export const createPushRepository = (db: Database) => ({
  /**
   * Returns false when this address belongs to someone else. A shared browser is fine: it proves with its keys
   * that it is the same one, and then follows whoever signed in last.
   */
  save: db.transaction((subscription: NewSubscription, maxPerPerson: number): boolean => {
    const { endpoint, userId, p256dh, auth } = subscription;
    const existing = db.query<Omit<Subscription, "endpoint" | "language">, [string]>("SELECT id, user_id AS userId, p256dh, auth FROM push_subscriptions WHERE endpoint = ?").get(endpoint);
    if (existing && existing.userId !== userId && (existing.p256dh !== p256dh || existing.auth !== auth)) return false;
    const language = subscription.language ?? db.query<{ language: Language }, [string]>("SELECT language FROM push_subscriptions WHERE session_hash = ? ORDER BY id DESC").get(subscription.sessionHash)?.language ?? DEFAULT_LANGUAGE;
    // Deleting first gives the row a new id, which marks it as the latest device.
    if (existing) db.query("DELETE FROM push_subscriptions WHERE id = ?").run(existing.id);
    db.query(`
      INSERT INTO push_subscriptions (id, user_id, session_hash, endpoint, p256dh, auth, language)
      VALUES ((SELECT coalesce(max(id), 0) + 1 FROM push_subscriptions), $userId, $sessionHash, $endpoint, $p256dh, $auth, $language)
    `).run({ ...subscription, language });
    db.query(`
      DELETE FROM push_subscriptions WHERE user_id = $userId AND id NOT IN (
        SELECT id FROM push_subscriptions WHERE user_id = $userId ORDER BY id DESC LIMIT $maxPerPerson
      )
    `).run({ userId, maxPerPerson });
    return true;
  }),
  removeOwn: (userId: number, endpoint: string): void =>
    void db.query("DELETE FROM push_subscriptions WHERE user_id = ? AND endpoint = ?").run(userId, endpoint),
  /** For addresses the push service no longer knows. */
  removeEndpoint: (endpoint: string): void => void db.query("DELETE FROM push_subscriptions WHERE endpoint = ?").run(endpoint),
  /** Only of sessions that are still valid. Signing out deletes the session, and with it the subscription. */
  of: (userIds: number[], now: number): Subscription[] =>
    db.query<Subscription, [string, number]>(`
      SELECT p.id, p.user_id AS userId, p.endpoint, p.p256dh, p.auth, p.language
      FROM push_subscriptions p JOIN sessions s ON s.token_hash = p.session_hash
      WHERE p.user_id IN (SELECT value FROM json_each(?)) AND s.expires_at > ? AND s.user_id = p.user_id
    `).all(JSON.stringify(userIds), now),

  message: (id: number): PushedMessage | null =>
    db.query<PushedMessage, [number]>(`
      SELECT x.conversation_id AS conversationId, c.direct_key IS NULL AS isGroup, c.name AS groupName,
        u.name AS senderName, u.avatar_url AS senderAvatar, x.text, m.kind, m.file_name AS fileName
      FROM messages x
      JOIN conversations c ON c.id = x.conversation_id
      JOIN users u ON u.id = x.sender_id
      LEFT JOIN media m ON m.id = x.media_id
      WHERE x.id = ?
    `).get(id),
  /** Those who are still in the conversation and have not read this message yet. */
  unreadReceivers: (messageId: number): Set<number> =>
    new Set(db.query<{ id: number }, [number]>(`
      SELECT cm.user_id AS id FROM messages x JOIN conversation_members cm ON cm.conversation_id = x.conversation_id
      WHERE x.id = ? AND cm.user_id <> x.sender_id AND cm.last_read_message_id < x.id
    `).all(messageId).map((r) => r.id)),
});
export type PushRepository = ReturnType<typeof createPushRepository>;
