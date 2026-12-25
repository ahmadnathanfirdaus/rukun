import { ViewModel, mutableStateOf, type MutableState, type State } from "compose-typescript";
import {
  EMPTY_DRAFT, MEDIA_LIMIT, canUseBackground, findProblem, isEmptyDraft, toNewPost, type DraftProblem, type PostDraft,
} from "../../../domain/posts/post-draft.ts";
import { MediaAttachments } from "../media/attachments.ts";
import type { PrepareMedia } from "../media/prepare-media.ts";
import type { PostServices } from "../store/post-overlays.ts";

export interface ComposerOptions {
  groupSlug?: string;
  /** Kept outside, so the draft can survive a reload. Files cannot. */
  draft?: MutableState<PostDraft>;
  prepare?: PrepareMedia;
  /** Posted or discarded, so the dialog can go. */
  onDone?: () => void;
}

/** Writing a new post. Lives as long as its dialog is open. */
export class ComposerViewModel extends ViewModel {
  readonly isPublishing = mutableStateOf(false);
  /** Closing would throw something away, so the person is asked first. */
  readonly isAskingToDiscard = mutableStateOf(false);
  readonly problem = mutableStateOf<DraftProblem | "failed" | null>(null);
  readonly attachments: MediaAttachments;
  readonly groupSlug?: string;
  private readonly content: MutableState<PostDraft>;
  private readonly onDone: () => void;

  constructor(private readonly services: Pick<PostServices, "store" | "createUploads">, { groupSlug, draft, prepare, onDone = () => {} }: ComposerOptions = {}) {
    super();
    this.groupSlug = groupSlug;
    this.onDone = onDone;
    this.content = draft ?? mutableStateOf(EMPTY_DRAFT);
    this.attachments = new MediaAttachments({ scope: this.viewModelScope, uploads: () => services.createUploads("post"), limit: MEDIA_LIMIT, prepare });
  }

  get draft(): State<PostDraft> { return this.content; }

  /** The chosen background, unless the text became too long or photos were added. */
  get background(): PostDraft["background"] {
    return this.backgroundAllowed ? this.content.value.background : null;
  }
  get backgroundAllowed(): boolean {
    return canUseBackground(this.content.value.text, this.attachments.items.length);
  }
  get canPublish(): boolean {
    return !this.isPublishing.value && findProblem(this.content.value, this.attachments.items) === null;
  }

  /** Chosen files do not come back after leaving the page. The text does: see ComposerOptions.draft. */
  get isUnsaved(): boolean {
    return this.attachments.items.length > 0 || this.isPublishing.value;
  }

  /** Asks first when there is something to lose. */
  close(): void {
    if (this.isPublishing.value) return;
    if (isEmptyDraft(this.content.value) && !this.attachments.items.length) this.discard();
    else this.isAskingToDiscard.value = true;
  }
  keepWriting(): void {
    this.isAskingToDiscard.value = false;
  }
  discard(): void {
    this.reset();
    this.isAskingToDiscard.value = false;
    this.onDone();
  }
  edit(change: Partial<PostDraft>): void {
    this.content.value = { ...this.content.value, ...change };
    this.problem.value = null;
  }

  async publish(): Promise<void> {
    if (this.isPublishing.value) return;
    const { items } = this.attachments;
    this.problem.value = findProblem(this.content.value, items);
    if (this.problem.value) return;
    this.isPublishing.value = true;
    try {
      await this.services.store.create(toNewPost(this.content.value, items.map((item) => item.mediaId!), this.groupSlug));
      this.reset();
      this.onDone();
    } catch {
      this.problem.value = "failed";
    }
    this.isPublishing.value = false;
  }

  /** The audience stays, because the next post is usually for the same people. */
  private reset(): void {
    this.content.value = { ...EMPTY_DRAFT, audience: this.content.value.audience };
    this.problem.value = null;
    this.attachments.clear();
  }

  protected override onCleared(): void {
    this.attachments.dispose();
  }
}
