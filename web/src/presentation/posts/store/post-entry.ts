import { derivedStateOf, mutableStateOf, structuralEqualityPolicy, type MutableState, type State } from "compose-typescript";
import type { Post, ReactionSummary } from "rukun-contract";

export interface PostCounts {
  commentCount: number;
  shareCount: number;
}
/** What the author wrote. Hardly ever changes, unlike the numbers around it. */
export type PostContent = Omit<Post, "reactions" | "isSaved" | keyof PostCounts>;

const split = ({ reactions, commentCount, shareCount, isSaved, ...content }: Post) =>
  ({ content, reactions, isSaved, counts: { commentCount, shareCount } });

/**
 * One post, shared by every place that shows it. The object stays the same while its content changes. Each part is
 * state of its own, compared by content, so a reaction does not redraw the text and photos, and neither does loading
 * the same post again.
 */
export class PostEntry {
  readonly id: number;
  private readonly parts: {
    content: MutableState<PostContent>;
    reactions: MutableState<ReactionSummary>;
    counts: MutableState<PostCounts>;
    isSaved: MutableState<boolean>;
  };
  private readonly deleted = mutableStateOf(false);
  /** Everything together. Read a single part while composing. */
  readonly post: State<Post>;

  constructor(post: Post) {
    this.id = post.id;
    const { content, reactions, counts, isSaved } = split(post);
    this.parts = {
      content: mutableStateOf<PostContent>(content, structuralEqualityPolicy()),
      reactions: mutableStateOf(reactions, structuralEqualityPolicy()),
      counts: mutableStateOf(counts, structuralEqualityPolicy()),
      isSaved: mutableStateOf(isSaved),
    };
    this.post = derivedStateOf(() => ({
      ...this.content.value, ...this.counts.value, reactions: this.reactions.value, isSaved: this.isSaved.value,
    }));
  }

  get content(): State<PostContent> { return this.parts.content; }
  get reactions(): State<ReactionSummary> { return this.parts.reactions; }
  get counts(): State<PostCounts> { return this.parts.counts; }
  get isSaved(): State<boolean> { return this.parts.isSaved; }
  get isDeleted(): State<boolean> { return this.deleted; }

  /** Only for PostStore. */
  change(change: Partial<Post>): void {
    const { content, reactions, counts, isSaved } = split({ ...this.post.value, ...change });
    this.parts.content.value = content;
    this.parts.reactions.value = reactions;
    this.parts.counts.value = counts;
    this.parts.isSaved.value = isSaved;
  }
  /** Only for PostStore. */
  markDeleted(): void {
    this.deleted.value = true;
  }
}
