import type { Comment, NewComment, Page, ReactionKind, ReactionSummary, Reactor } from "rukun-contract";

export const COMMENT_LIMIT = 2000;

export interface CommentRepository {
  /** Top-level comments, or the replies to `parentId`. */
  list(postId: number, parentId: number | null, cursor: string | null, signal?: AbortSignal): Promise<Page<Comment>>;
  add(postId: number, comment: NewComment): Promise<Comment>;
  remove(id: number): Promise<void>;
  react(id: number, kind: ReactionKind | null): Promise<ReactionSummary>;
  reactors(id: number, signal?: AbortSignal): Promise<Reactor[]>;
}
