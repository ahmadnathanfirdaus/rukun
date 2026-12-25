import type { PagingSource } from "compose-typescript";
import type { NewPost, Post, PostUpdate, ReactionKind, ReactionSummary } from "rukun-contract";
import type { PostRepository } from "../../../domain/posts/post.ts";
import { withReaction } from "../../../domain/posts/reaction.ts";
import type { Notify } from "./notices.ts";
import { OptimisticUpdates } from "./optimistic-updates.ts";
import { PostEntry } from "./post-entry.ts";

/** What happened to a post, for lists that have to follow. */
export interface PostEvent {
  type: "created" | "deleted" | "saved" | "unsaved";
  entry: PostEntry;
}

/** The post that a new share points to: sharing a share passes on its original. */
export const originalOf = (post: Post): Post => (post.shared && post.shared !== "unavailable" ? post.shared : post);

/** Only public posts can be shared, and a share only as long as its original is there. */
export const canShare = (post: Pick<Post, "shared" | "audience">): boolean =>
  post.shared !== "unavailable" && (post.shared ?? post).audience === "public";

/** Every post loaded so far. Lives as long as the tab, so a change made in one place shows up everywhere. */
export class PostStore {
  private readonly entries = new Map<number, PostEntry>();
  private readonly listeners = new Set<(event: PostEvent) => void>();
  private readonly reactions: OptimisticUpdates<ReactionKind | null, ReactionSummary>;
  private readonly bookmarks: OptimisticUpdates<boolean, boolean>;

  constructor(private readonly repository: PostRepository, private readonly notify: Notify) {
    const onFailure = () => notify("action_failed");
    this.reactions = new OptimisticUpdates({
      request: (id, kind) => repository.react(id, kind),
      show: (id, reactions) => this.entries.get(id)?.change({ reactions }),
      onFailure,
    });
    this.bookmarks = new OptimisticUpdates({
      request: (id, isSaved) => repository.setSaved(id, isSaved),
      show: (id, isSaved) => {
        const entry = this.entries.get(id);
        if (!entry || entry.isSaved.value === isSaved) return;
        entry.change({ isSaved });
        this.tell({ type: isSaved ? "saved" : "unsaved", entry });
      },
      onFailure,
    });
  }

  find(id: number): PostEntry | undefined {
    return this.entries.get(id);
  }

  /** Remembers a post from the server and returns its shared entry. */
  track(post: Post): PostEntry {
    const known = this.entries.get(post.id);
    // The original inside a share comes without its own original.
    if (post.shared && post.shared !== "unavailable") {
      this.track({ ...post.shared, shared: post.shared.shared ?? this.entries.get(post.shared.id)?.post.value.shared ?? null });
    }
    if (!known) {
      const entry = new PostEntry(post);
      this.entries.set(post.id, entry);
      return entry;
    }
    const { reactions, isSaved } = known;
    known.change({
      ...post,
      // A choice still on its way to the server is newer than what the server just sent.
      ...(this.reactions.isPending(post.id) && { reactions: reactions.value }),
      ...(this.bookmarks.isPending(post.id) && { isSaved: isSaved.value }),
    });
    return known;
  }

  source(load: PagingSource<Post>): PagingSource<PostEntry> {
    return async (cursor, signal) => {
      const page = await load(cursor, signal);
      return { items: page.items.map((post) => this.track(post)), nextCursor: page.nextCursor };
    };
  }

  /** Returns a function that stops listening. */
  follow(listener: (event: PostEvent) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  private tell(event: PostEvent): void {
    for (const listener of this.listeners) listener(event);
  }

  react(entry: PostEntry, kind: ReactionKind | null): void {
    const before = entry.reactions.value;
    this.reactions.choose(entry.id, kind, before, withReaction(before, kind));
  }

  setSaved(entry: PostEntry, isSaved: boolean): void {
    this.bookmarks.choose(entry.id, isSaved, entry.isSaved.value, isSaved);
    this.notify(isSaved ? "notice_saved" : "notice_unsaved");
  }

  countComments(postId: number, change: number): void {
    const entry = this.entries.get(postId);
    entry?.change({ commentCount: Math.max(0, entry.counts.value.commentCount + change) });
  }

  /** The three below reject when the server refuses, so the open dialog can say so. */
  async create(draft: NewPost): Promise<PostEntry> {
    const entry = this.track(await this.repository.create(draft));
    this.tell({ type: "created", entry });
    return entry;
  }
  async share(original: Post, message: Pick<NewPost, "text" | "audience">): Promise<void> {
    await this.create({ ...message, sharedPostId: original.id });
    // The answer may already carry the new count; the entry of the original is the place to look.
    const entry = this.entries.get(original.id);
    if (entry && entry.counts.value.shareCount <= original.shareCount) entry.change({ shareCount: original.shareCount + 1 });
    this.notify("notice_shared");
  }
  async update(entry: PostEntry, change: PostUpdate): Promise<void> {
    this.track(await this.repository.update(entry.id, change));
    this.notify("notice_edited");
  }
  async remove(entry: PostEntry): Promise<void> {
    await this.repository.remove(entry.id);
    entry.markDeleted();
    this.tell({ type: "deleted", entry });
    this.notify("notice_deleted");
  }
}
