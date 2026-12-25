import type { Database } from "bun:sqlite";
import type { GroupSummary } from "rukun-contract";
import { createGroupRepository } from "./repository.ts";

/** See Dependencies.summarizeGroups. Owned by the groups context. */
export const createGroupSummarizer = (db: Database) => {
  const repository = createGroupRepository(db);
  return (ids: number[], viewerId: number): GroupSummary[] => {
    if (!ids.length) return [];
    const cards = new Map(repository.cards(ids, viewerId).map((row) => {
      const { isPrivate, role, ...rest } = row;
      return [row.id, { ...rest, isPrivate: Boolean(isPrivate), membership: role ?? "none" }] as const;
    }));
    return ids.flatMap((id) => cards.get(id) ?? []);
  };
};
