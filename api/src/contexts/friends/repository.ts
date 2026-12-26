import type { Database } from "bun:sqlite";
import { containsPattern } from "../search/like.ts";
import type { Cursor } from "../../shared/http/cursor.ts";
import { orderedPair, type UserRow } from "../../shared/people.ts";

export interface FriendshipRow {
  requested_by: number;
  accepted_at: number | null;
}
export interface RankedRow {
  id: number;
  rank: number;
}

export const createFriendRepository = (db: Database) => ({
  exists: (userId: number): boolean => db.query("SELECT 1 FROM users WHERE id = ?").get(userId) !== null,
  idOf: (username: string): number | null =>
    db.query<{ id: number }, [string]>("SELECT id FROM users WHERE username = ?").get(username)?.id ?? null,

  codeOf: (userId: number): string | null =>
    db.query<{ friend_code: string | null }, [number]>("SELECT friend_code FROM users WHERE id = ?").get(userId)?.friend_code ?? null,
  /** Returns false when somebody else has this code already. */
  setCode: (userId: number, code: string): boolean =>
    db.query("UPDATE OR IGNORE users SET friend_code = ? WHERE id = ?").run(code, userId).changes > 0,
  idOfCode: (code: string): number | null =>
    db.query<{ id: number }, [string]>("SELECT id FROM users WHERE friend_code = ?").get(code)?.id ?? null,

  find: (a: number, b: number): FriendshipRow | null =>
    db.query<FriendshipRow, [number, number]>("SELECT requested_by, accepted_at FROM friendships WHERE user_a = ? AND user_b = ?")
      .get(...orderedPair(a, b)),
  request: (from: number, to: number, at: number): void =>
    void db.query("INSERT INTO friendships (user_a, user_b, requested_by, created_at) VALUES (?, ?, ?, ?)")
      .run(...orderedPair(from, to), from, at),
  accept: (a: number, b: number, at: number): void =>
    void db.query("UPDATE friendships SET accepted_at = ? WHERE user_a = ? AND user_b = ?").run(at, ...orderedPair(a, b)),
  /** Returns whether there was anything to remove. */
  remove: (a: number, b: number): boolean =>
    db.query("DELETE FROM friendships WHERE user_a = ? AND user_b = ?").run(...orderedPair(a, b)).changes > 0,

  /** Newest friendships first; `search` matches part of the name or username. */
  friendsOf: (userId: number, search: string, cursor: Cursor | null, limit: number): RankedRow[] =>
    db.query<RankedRow, Record<string, number | string | null>>(`
      SELECT u.id, f.since AS rank FROM friends f JOIN users u ON u.id = f.friend_id
      WHERE f.user_id = $user
        AND ($at IS NULL OR (f.since, u.id) < ($at, $id))
        AND (u.name LIKE $pattern ESCAPE '\\' OR u.username LIKE $pattern ESCAPE '\\')
      ORDER BY f.since DESC, u.id DESC LIMIT $limit
    `).all({ user: userId, at: cursor?.at ?? null, id: cursor?.id ?? null, pattern: containsPattern(search), limit }),

  /** Newest first; the rank is the time of the request. */
  incomingRequests: (userId: number, cursor: Cursor | null, limit: number): RankedRow[] =>
    db.query<RankedRow, Record<string, number>>(`
      SELECT requested_by AS id, created_at AS rank FROM friendships
      WHERE receiver_id = $user AND accepted_at IS NULL AND (created_at, requested_by) < ($at, $id)
      ORDER BY created_at DESC, requested_by DESC LIMIT $limit
    `).all({ user: userId, at: cursor?.at ?? Number.MAX_SAFE_INTEGER, id: cursor?.id ?? 0, limit }),

  recentlyActive: (userId: number, limit: number): UserRow[] =>
    db.query<UserRow, [number, number]>(`
      SELECT u.id, u.username, u.name, u.avatar_url, u.last_seen_at FROM friends f JOIN users u ON u.id = f.friend_id
      WHERE f.user_id = ? ORDER BY u.last_seen_at DESC, u.id LIMIT ?
    `).all(userId, limit),

  /**
   * Friends of friends, then people from the same city. One mutual friend always weighs more than the city,
   * which only decides between people with equally many.
   */
  suggestions: (userId: number, cursor: Cursor | null, limit: number): RankedRow[] =>
    db.query<RankedRow, Record<string, number | null>>(`
      WITH mine AS MATERIALIZED (SELECT friend_id AS id FROM friends WHERE user_id = $user),
      related AS MATERIALIZED (
        SELECT user_b AS id FROM friendships WHERE user_a = $user
        UNION ALL SELECT user_a FROM friendships WHERE user_b = $user
      ),
      -- Both sides by hand: joining the view would first build it for everyone.
      mutual AS MATERIALIZED (
        SELECT id, count(*) AS total FROM (
          SELECT f.user_b AS id FROM mine CROSS JOIN friendships f ON f.user_a = mine.id AND f.accepted_at IS NOT NULL
          UNION ALL
          SELECT f.user_a FROM mine CROSS JOIN friendships f ON f.user_b = mine.id AND f.accepted_at IS NOT NULL
        ) GROUP BY id
      ),
      ranked AS (
        SELECT u.id, 2 * coalesce(m.total, 0)
          + coalesce(u.city = (SELECT city FROM users WHERE id = $user) COLLATE NOCASE, 0) AS rank
        FROM users u LEFT JOIN mutual m ON m.id = u.id
        WHERE u.id <> $user AND u.id NOT IN (SELECT id FROM related)
      )
      SELECT id, rank FROM ranked
      WHERE rank > 0 AND ($at IS NULL OR (rank, id) < ($at, $id))
      ORDER BY rank DESC, id DESC LIMIT $limit
    `).all({ user: userId, at: cursor?.at ?? null, id: cursor?.id ?? null, limit }),
});
export type FriendRepository = ReturnType<typeof createFriendRepository>;
