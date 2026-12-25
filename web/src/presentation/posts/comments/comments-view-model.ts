import { ViewModel, mutableStateOf } from "compose-typescript";
import type { Comment, ReactionKind, ReactionSummary } from "rukun-contract";
import { COMMENT_LIMIT, type CommentRepository } from "../../../domain/posts/comment.ts";
import { withReaction } from "../../../domain/posts/reaction.ts";
import type { Notify } from "../store/notices.ts";
import { OptimisticUpdates } from "../store/optimistic-updates.ts";
import type { PostStore } from "../store/post-store.ts";
import { CommentThread } from "./comment-thread.ts";

export class CommentsViewModel extends ViewModel {
  readonly top: CommentThread;
  private readonly replies = new Map<number, CommentThread>();
  /** Comments whose replies are shown. */
  private readonly opened = mutableStateOf<ReadonlySet<number>>(new Set());
  private readonly reactions: OptimisticUpdates<ReactionKind | null, ReactionSummary>;

  constructor(
    readonly postId: number,
    private readonly repository: CommentRepository,
    private readonly store: PostStore,
    private readonly notify: Notify,
  ) {
    super();
    this.top = new CommentThread(null, this.viewModelScope, repository, postId);
    this.reactions = new OptimisticUpdates({
      request: (id, kind) => repository.react(id, kind),
      show: (id, reactions) => {
        for (const thread of [this.top, ...this.replies.values()]) thread.change(id, (c) => ({ ...c, reactions }));
      },
      onFailure: () => notify("action_failed"),
    });
  }

  /** The replies to a comment while they are shown. */
  repliesTo(comment: Comment): CommentThread | null {
    return this.opened.value.has(comment.id) ? this.replies.get(comment.id) ?? null : null;
  }
  closeReplies(comment: Comment): void {
    this.opened.value = new Set([...this.opened.value].filter((id) => id !== comment.id));
  }
  /** Loads the replies the first time they are opened. */
  openReplies(comment: Comment): CommentThread {
    this.opened.value = new Set([...this.opened.value, comment.id]);
    const known = this.replies.get(comment.id);
    if (known) return known;
    const thread = new CommentThread(comment.id, this.viewModelScope, this.repository, this.postId);
    this.replies.set(comment.id, thread);
    return thread;
  }

  react(comment: Comment, kind: ReactionKind | null): void {
    this.reactions.choose(comment.id, kind, comment.reactions, withReaction(comment.reactions, kind));
  }

  /** The text stays in the field until the server has accepted it. */
  async send(thread: CommentThread): Promise<void> {
    const text = thread.draft.value.trim();
    if (!text || text.length > COMMENT_LIMIT || thread.isSending.value) return;
    thread.isSending.value = true;
    try {
      const comment = await this.repository.add(this.postId, { text, parentId: thread.parentId });
      thread.draft.value = "";
      thread.add(comment);
      this.count(thread.parentId, 1);
    } catch {
      this.notify("action_failed");
    }
    thread.isSending.value = false;
  }

  async remove(comment: Comment): Promise<void> {
    const thread = comment.parentId === null ? this.top : this.replies.get(comment.parentId);
    try {
      await this.repository.remove(comment.id);
      thread?.remove(comment.id);
      this.count(comment.parentId, -1 - comment.replyCount);
    } catch {
      this.notify("action_failed");
    }
  }

  private count(parentId: number | null, change: number): void {
    this.store.countComments(this.postId, change);
    if (parentId !== null) this.top.change(parentId, (c) => ({ ...c, replyCount: c.replyCount + change }));
  }
}
