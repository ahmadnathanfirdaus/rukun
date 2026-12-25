import { ViewModel, mutableStateOf } from "compose-typescript";
import type { NewStory, PostBackground } from "rukun-contract";
import { STORY_TEXT_LIMIT } from "../../../domain/posts/story.ts";
import { MediaAttachments } from "../media/attachments.ts";
import type { PrepareMedia } from "../media/prepare-media.ts";
import type { CreateUploads } from "../store/post-overlays.ts";

/** A story is either one photo or video with an optional line of text, or text on a colored background. */
export class StoryComposerViewModel extends ViewModel {
  readonly text = mutableStateOf("");
  readonly background = mutableStateOf<PostBackground>("ocean");
  readonly status = mutableStateOf<"editing" | "sending" | "failed">("editing");
  readonly isAskingToDiscard = mutableStateOf(false);
  readonly attachments: MediaAttachments;

  constructor(
    createUploads: CreateUploads, private readonly create: (story: NewStory) => Promise<void>, private readonly onDone: () => void,
    prepare?: PrepareMedia,
  ) {
    super();
    this.attachments = new MediaAttachments({ scope: this.viewModelScope, uploads: () => createUploads("story"), limit: 1, prepare });
  }

  get canSubmit(): boolean {
    const [file] = this.attachments.items;
    const text = this.text.value.trim();
    return this.status.value !== "sending" && text.length <= STORY_TEXT_LIMIT && (file ? file.mediaId !== null : text !== "");
  }

  /** Nothing of a story is kept anywhere else. */
  get isUnsaved(): boolean {
    return this.text.value.trim() !== "" || this.attachments.items.length > 0;
  }
  /** Asks first when there is something to lose. */
  close(): void {
    if (this.status.value === "sending") return;
    if (this.isUnsaved) this.isAskingToDiscard.value = true;
    else this.onDone();
  }

  discard(): void {
    this.isAskingToDiscard.value = false;
    this.onDone();
  }

  async submit(): Promise<void> {
    if (!this.canSubmit) return;
    this.status.value = "sending";
    const [file] = this.attachments.items;
    try {
      await this.create({
        text: this.text.value.trim() || null,
        background: file ? null : this.background.value,
        mediaId: file?.mediaId ?? null,
      });
      this.onDone();
    } catch {
      this.status.value = "failed";
    }
  }

  protected override onCleared(): void {
    this.attachments.dispose();
  }
}
