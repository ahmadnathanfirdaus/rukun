import type { ReactionKind, ReactionSummary, Reactor, UserSummary } from "rukun-contract";
import { createReader } from "../../shared/validation.ts";
import { REACTION_KINDS } from "./model.ts";
import type { ReactionRepository } from "./repository.ts";

const MAX_REACTORS = 100;

interface Options<T> {
  repository: ReactionRepository;
  /** Finds what is being reacted to, and fails when the viewer may not see it. */
  requireVisible: (id: number, viewerId: number) => T;
  loadPeople: (ids: number[]) => Map<number, UserSummary>;
  /** Runs only when the reaction is new or of another kind than before. */
  onReacted: (target: T, viewerId: number, kind: ReactionKind) => void;
  now: () => number;
}

/** The same rules for posts and comments. */
export const createReactionService = <T>({ repository, requireVisible, loadPeople, onReacted, now }: Options<T>) => ({
  react: (id: number, viewerId: number, input: Record<string, unknown>): ReactionSummary => {
    const target = requireVisible(id, viewerId);
    const reader = createReader(input);
    const kind = reader.oneOf("kind", REACTION_KINDS);
    reader.done();
    if (repository.set(id, viewerId, kind, now())) onReacted(target, viewerId, kind);
    return repository.summary(id, viewerId);
  },
  remove: (id: number, viewerId: number): ReactionSummary => {
    requireVisible(id, viewerId);
    repository.remove(id, viewerId);
    return repository.summary(id, viewerId);
  },
  reactors: (id: number, viewerId: number, kindFilter: string | null): Reactor[] => {
    requireVisible(id, viewerId);
    const reader = createReader({ kind: kindFilter || null });
    const kind = reader.optionalOneOf("kind", REACTION_KINDS);
    reader.done();
    const rows = repository.reactors(id, kind, MAX_REACTORS);
    const people = loadPeople(rows.map((r) => r.userId));
    return rows.map((r) => ({ person: people.get(r.userId)!, kind: r.kind }));
  },
});
export type ReactionService = Pick<ReturnType<typeof createReactionService>, "react" | "remove" | "reactors">;
