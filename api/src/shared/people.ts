import type { Database } from "bun:sqlite";
import type { UserSummary } from "rukun-contract";

/** Someone counts as online shortly after their last activity. */
export const ONLINE_WINDOW_MS = 5 * 60 * 1000;

export interface UserRow {
  id: number;
  username: string;
  name: string;
  avatar_url: string;
  last_seen_at: number;
}
export const toUserSummary = (row: UserRow, now = Date.now()): UserSummary => ({
  id: row.id,
  username: row.username,
  name: row.name,
  avatarUrl: row.avatar_url,
  isOnline: now - row.last_seen_at < ONLINE_WINDOW_MS,
});

/** Loads many people in one query, keyed by id. */
export const loadPeople = (db: Database, ids: Iterable<number>): Map<number, UserSummary> => {
  const rows = db.query<UserRow, [string]>(
    "SELECT id, username, name, avatar_url, last_seen_at FROM users WHERE id IN (SELECT value FROM json_each(?))",
  ).all(JSON.stringify([...new Set(ids)]));
  return new Map(rows.map((r) => [r.id, toUserSummary(r)]));
};

/** The order in which friendships and direct conversations store two people. */
export const orderedPair = (a: number, b: number): [number, number] => (a < b ? [a, b] : [b, a]);

export const areFriends = (db: Database, a: number, b: number): boolean =>
  db.query("SELECT 1 FROM friendships WHERE user_a = ? AND user_b = ? AND accepted_at IS NOT NULL").get(...orderedPair(a, b)) !== null;
