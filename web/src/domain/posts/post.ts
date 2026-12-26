import type { NewReport, NewPost, Page, Post, PostUpdate, ReactionKind, ReactionSummary, Reactor } from "rukun-contract";

export interface PostRepository {
  feed(cursor: string | null, signal?: AbortSignal): Promise<Page<Post>>;
  saved(cursor: string | null, signal?: AbortSignal): Promise<Page<Post>>;
  /** null when the post does not exist or may not be seen. */
  find(id: number, signal?: AbortSignal): Promise<Post | null>;
  create(post: NewPost): Promise<Post>;
  update(id: number, change: PostUpdate): Promise<Post>;
  remove(id: number): Promise<void>;
  setSaved(id: number, isSaved: boolean): Promise<boolean>;
  /** null takes the reaction back. */
  react(id: number, kind: ReactionKind | null): Promise<ReactionSummary>;
  /** Only for posts in groups: their admins decide. */
  report(id: number, report: NewReport): Promise<void>;
  reactors(id: number, signal?: AbortSignal): Promise<Reactor[]>;
}
