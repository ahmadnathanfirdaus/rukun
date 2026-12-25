import type { Database } from "bun:sqlite";

export const createPresenceRepository = (db: Database) => ({
  touch: (userIds: number[], now: number): void => {
    db.query("UPDATE users SET last_seen_at = ? WHERE id IN (SELECT value FROM json_each(?))").run(now, JSON.stringify(userIds));
  },
  friendIds: (userId: number): number[] =>
    db.query<{ id: number }, [number]>("SELECT friend_id AS id FROM friends WHERE user_id = ?").all(userId).map((r) => r.id),
});
