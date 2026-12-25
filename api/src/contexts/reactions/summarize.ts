import type { Database } from "bun:sqlite";
import type { ReactionKind, ReactionSummary } from "rukun-contract";
import { REACTION_KINDS, REACTION_TABLES, type ReactionTarget } from "./model.ts";

const TOP_KINDS = 3;
export const NO_REACTIONS: ReactionSummary = { total: 0, top: [], mine: null };

/** Summaries for many posts or comments in one query. Ids without reactions are left out; use NO_REACTIONS for them. */
export const summarizeReactions = (db: Database, target: ReactionTarget, ids: number[], viewerId: number): Map<number, ReactionSummary> => {
  const { table, column } = REACTION_TABLES[target];
  const rows = db.query<{ id: number; kind: ReactionKind; total: number; isMine: number }, { ids: string; viewer: number }>(`
    SELECT ${column} AS id, kind, count(*) AS total, max(user_id = $viewer) AS isMine
    FROM ${table} WHERE ${column} IN (SELECT value FROM json_each($ids))
    GROUP BY ${column}, kind
  `).all({ ids: JSON.stringify(ids), viewer: viewerId });

  rows.sort((a, b) => b.total - a.total || REACTION_KINDS.indexOf(a.kind) - REACTION_KINDS.indexOf(b.kind));
  const summaries = new Map<number, ReactionSummary>();
  for (const { id, kind, total, isMine } of rows) {
    const summary = summaries.get(id) ?? NO_REACTIONS;
    summaries.set(id, {
      total: summary.total + total,
      top: summary.top.length < TOP_KINDS ? [...summary.top, kind] : summary.top,
      mine: isMine ? kind : summary.mine,
    });
  }
  return summaries;
};
