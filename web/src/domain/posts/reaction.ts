import type { ReactionKind, ReactionSummary } from "rukun-contract";

export const REACTION_KINDS: ReactionKind[] = ["like", "love", "care", "haha", "wow", "sad", "angry"];
const SHOWN_KINDS = 3;

/** The summary after the viewer changes their reaction, as far as it can be told without the server. */
export const withReaction = (summary: ReactionSummary, mine: ReactionKind | null): ReactionSummary => {
  const others = summary.total - (summary.mine ? 1 : 0);
  // Every shown kind has at least one person. Fewer others than kinds means the viewer was the only one with theirs.
  const top = summary.top.filter((kind) => kind !== summary.mine || others >= summary.top.length);
  if (mine && !top.includes(mine) && top.length < SHOWN_KINDS) top.push(mine);
  return { total: others + (mine ? 1 : 0), top: others || mine ? top : [], mine };
};
