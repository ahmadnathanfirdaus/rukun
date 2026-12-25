import type { ReactionKind } from "rukun-contract";

/** Also the order in which equally popular kinds are listed. */
export const REACTION_KINDS: readonly ReactionKind[] = ["like", "love", "care", "haha", "wow", "sad", "angry"];

/** What can be reacted to. */
export type ReactionTarget = "post" | "comment";
export const REACTION_TABLES: Record<ReactionTarget, { table: string; column: string }> = {
  post: { table: "post_reactions", column: "post_id" },
  comment: { table: "comment_reactions", column: "comment_id" },
};
