import { Pager, derivedStateOf, mutableStateOf, type State, type ViewModelScope } from "compose-typescript";
import type { Comment } from "rukun-contract";
import type { CommentRepository } from "../../../domain/posts/comment.ts";

/** The comments of a post, or the replies to one comment, together with the text being written there. */
export class CommentThread {
  readonly draft = mutableStateOf("");
  readonly isSending = mutableStateOf(false);
  readonly pager: Pager<Comment>;
  readonly comments: State<readonly Comment[]>;
  /** Replies written here since the thread was opened. They continue the conversation, below pages that are not loaded yet. */
  private readonly written = mutableStateOf<readonly Comment[]>([]);

  constructor(readonly parentId: number | null, scope: ViewModelScope, repository: CommentRepository, postId: number) {
    this.pager = new Pager({ scope, source: (cursor, signal) => repository.list(postId, parentId, cursor, signal), itemKey: (c) => c.id });
    this.comments = derivedStateOf(() => {
      const { items } = this.pager;
      const written = this.written.value.filter((w) => !items.some((c) => c.id === w.id));
      return written.length ? [...items, ...written] : items;
    });
  }

  /** New comments go on top, where they are seen. */
  add(comment: Comment): void {
    if (this.parentId === null) this.pager.prepend(comment);
    else this.written.value = [...this.written.value, comment];
  }
  change(id: number, change: (comment: Comment) => Comment): void {
    this.pager.update(id, change);
    this.written.value = this.written.value.map((c) => (c.id === id ? change(c) : c));
  }
  remove(id: number): void {
    this.pager.remove(id);
    this.written.value = this.written.value.filter((c) => c.id !== id);
  }
}
