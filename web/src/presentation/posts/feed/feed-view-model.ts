import { Pager, ViewModel, mutableStateOf, type CursorPage, type PagingSource, type State } from "compose-typescript";
import type { Post } from "rukun-contract";
import type { PostEntry } from "../store/post-entry.ts";
import type { PostEvent, PostStore } from "../store/post-store.ts";

/** Enough to load the same posts again: how many there were, and which one was first. */
export interface FeedExtent {
  count: number;
  firstId: number;
}
/** Somebody who read further than this starts a little higher after a reload, instead of waiting for all of it. */
const MOST_RESTORED = 100;

export interface FeedOptions {
  /** Posts the viewer creates here, or on their timeline when there is no group, appear at the start. */
  composer?: { groupSlug?: string };
  /** For the saved page: a post leaves the list once it is no longer saved. */
  savedOnly?: boolean;
  /** Starts with these posts. What was posted since then waits behind the button for new posts. */
  resume?: FeedExtent | null;
}

export class FeedViewModel extends ViewModel {
  readonly pager: Pager<PostEntry>;
  private readonly source: PagingSource<PostEntry>;
  private readonly waiting = mutableStateOf<readonly PostEntry[]>([]);
  /** The newest page has nothing in common with the list, so there may be more in between. */
  private hasGap = false;
  /** These went on top at once, so they say nothing about how far the list goes back. */
  private readonly createdHere = new Set<PostEntry>();
  /** Until the first posts are there. */
  private resume: FeedExtent | null;
  private loadedAt = Date.now();
  private lookedAt = Date.now();
  /** Puts back what was taken out of the saved list, when the server refuses. */
  private readonly undoUnsave = new Map<number, () => void>();
  private readonly stopFollowing: () => void;

  constructor(store: PostStore, source: PagingSource<Post>, readonly options: FeedOptions = {}) {
    super();
    this.source = store.source(source);
    this.resume = options.resume ?? null;
    this.pager = new Pager({
      scope: this.viewModelScope, itemKey: (entry) => entry.id,
      source: (cursor, signal) => (cursor === null && this.resume ? this.loadAgain(this.resume, signal) : this.source(cursor, signal)),
    });
    this.stopFollowing = store.follow((event) => this.onPostEvent(event));
  }

  /** Posts by others since the list was loaded. They wait, so nothing moves while someone is reading. */
  get newer(): State<readonly PostEntry[]> { return this.waiting; }

  /** null while there is nothing to come back to. */
  get extent(): FeedExtent | null {
    const { items } = this.pager;
    return items.length ? { count: items.length, firstId: items[0].id } : null;
  }
  /** Loading again, with the posts from before still there. */
  get isRefreshing(): boolean {
    return this.pager.hasLoaded && this.pager.refreshState.status === "loading";
  }

  /** Keeps the list when coming back from a post, but not when it is from much earlier. */
  refreshIfOlderThan(millis: number): void {
    if (Date.now() - this.loadedAt >= millis) this.refresh();
  }

  /** Looks for posts newer than the list, at most once per `millis`. */
  lookForNewer(millis: number): void {
    const { pager } = this;
    if (!pager.hasLoaded || pager.refreshState.status === "loading" || Date.now() - this.lookedAt < millis) return;
    this.lookedAt = Date.now();
    this.viewModelScope.launch(async (signal) => {
      try {
        const { items } = await this.source(null, signal);
        if (signal.aborted) return;
        const shown = new Set(pager.items);
        const end = items.findLastIndex((entry) => shown.has(entry) && !this.createdHere.has(entry));
        this.hasGap = end < 0 && shown.size > this.createdHere.size;
        this.waiting.value = (end < 0 ? items : items.slice(0, end)).filter((entry) => !shown.has(entry));
      } catch {
        // Nobody asked for this, so nobody has to hear about it. The next look tries again.
      }
    });
  }
  showNewer(): void {
    if (this.hasGap) return this.refresh();
    for (const entry of [...this.waiting.value].reverse()) this.pager.prepend(entry);
    this.waiting.value = [];
  }

  /** All posts of an earlier visit as one page. */
  private async loadAgain({ count, firstId }: FeedExtent, signal: AbortSignal): Promise<CursorPage<PostEntry>> {
    const items: PostEntry[] = [];
    const wanted = Math.min(count, MOST_RESTORED);
    let nextCursor: string | null = null;
    let start = -1;
    do {
      const page: CursorPage<PostEntry> = await this.source(nextCursor, signal);
      items.push(...page.items);
      nextCursor = page.nextCursor;
      start = items.findIndex((entry) => entry.id === firstId);
    } while (nextCursor && items.length < wanted + Math.max(0, start));
    this.resume = null;
    if (start <= 0) return { items, nextCursor };
    if (!signal.aborted) this.waiting.value = items.slice(0, start);
    return { items: items.slice(start), nextCursor };
  }

  refresh(): void {
    this.loadedAt = this.lookedAt = Date.now();
    this.hasGap = false;
    this.waiting.value = [];
    this.createdHere.clear();
    this.pager.refresh();
  }

  private onPostEvent({ type, entry }: PostEvent): void {
    const { composer, savedOnly } = this.options;
    if (type === "created") {
      if (!composer || entry.content.value.group?.slug !== composer.groupSlug) return;
      this.pager.prepend(entry);
      this.createdHere.add(entry);
    } else if (type === "deleted") {
      this.pager.remove(entry.id);
      this.createdHere.delete(entry);
      this.waiting.value = this.waiting.value.filter((e) => e !== entry);
    } else if (savedOnly && type === "unsaved") {
      this.undoUnsave.set(entry.id, this.pager.remove(entry.id));
    } else if (savedOnly) {
      this.undoUnsave.get(entry.id)?.();
      this.undoUnsave.delete(entry.id);
    }
  }

  protected override onCleared(): void {
    this.stopFollowing();
  }
}
