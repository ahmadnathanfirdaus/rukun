import type { Database } from "bun:sqlite";
import type { ReactionKind, ReactionSummary } from "rukun-contract";
import { REACTION_TABLES, type ReactionTarget } from "./model.ts";
import { NO_REACTIONS, summarizeReactions } from "./summarize.ts";

export const createReactionRepository = (db: Database, target: ReactionTarget) => {
  const { table, column } = REACTION_TABLES[target];
  return {
    summary: (id: number, viewerId: number): ReactionSummary => summarizeReactions(db, target, [id], viewerId).get(id) ?? NO_REACTIONS,

    /** false when the person had already reacted this way. */
    set: (id: number, userId: number, kind: ReactionKind, at: number): boolean =>
      db.query(`
        INSERT INTO ${table} (${column}, user_id, kind, created_at) VALUES ($id, $user, $kind, $at)
        ON CONFLICT DO UPDATE SET kind = excluded.kind, created_at = excluded.created_at WHERE kind <> excluded.kind
      `).run({ id, user: userId, kind, at }).changes > 0,

    remove: (id: number, userId: number): void =>
      void db.query(`DELETE FROM ${table} WHERE ${column} = ? AND user_id = ?`).run(id, userId),

    /** Newest first. */
    reactors: (id: number, kind: ReactionKind | null, limit: number): { userId: number; kind: ReactionKind }[] =>
      db.query<{ userId: number; kind: ReactionKind }, { id: number; kind: string | null; limit: number }>(`
        SELECT user_id AS userId, kind FROM ${table}
        WHERE ${column} = $id AND ($kind IS NULL OR kind = $kind)
        ORDER BY created_at DESC, user_id DESC LIMIT $limit
      `).all({ id, kind, limit }),
  };
};
export type ReactionRepository = ReturnType<typeof createReactionRepository>;
