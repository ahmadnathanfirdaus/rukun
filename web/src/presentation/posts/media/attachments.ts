import { mutableStateOf, snapshotFlow, type State, type ViewModelScope } from "compose-typescript";
import type { PickedFiles, UploadHandle } from "compose-typescript/files";
import type { ImagePresetName } from "compose-typescript/image";
import type { MediaItem, UploadCompletion } from "rukun-contract";
import type { MediaUploads } from "../../../di/uploads.ts";
import type { CreateUploads } from "../store/post-overlays.ts";
import { savedPhotoQuality } from "../../shared/photo-quality.ts";
import { MediaProblemError, prepareOnDevice, type MediaProblem, type PrepareMedia } from "./prepare-media.ts";

export interface RejectedMedia {
  name: string;
  reason: MediaProblem;
}

/** One photo or video on its way to a post or story. */
export class Attachment {
  readonly isVideo: boolean;
  private readonly sending = mutableStateOf<UploadHandle<MediaItem> | null>(null);
  private readonly trouble = mutableStateOf<MediaProblem | null>(null);
  private readonly still: { value: File | null };
  private work: { cancel(): void } | null = null;

  constructor(readonly key: number, readonly file: File) {
    this.isVideo = !file.type.startsWith("image/") && !/\.(hei[cf]|avif)$/i.test(file.name);
    this.still = mutableStateOf<File | null>(this.isVideo ? null : file);
  }

  /** null while the file is still being prepared on this device. */
  get upload(): UploadHandle<MediaItem> | null { return this.sending.value; }
  get problem(): MediaProblem | null { return this.trouble.value; }
  /** Picture for the list: the photo itself, or a frame of the video. */
  get picture(): File | null { return this.still.value; }
  /** Set once the server has everything. */
  get mediaId(): number | null { return this.sending.value?.result?.id ?? null; }
  get hasFailed(): boolean { return this.trouble.value !== null || this.sending.value?.status === "failed"; }

  /** @internal */
  begin(work: { cancel(): void }): void { this.work = work; }
  /** @internal */
  show(picture: File): void { this.still.value = picture; }
  /** @internal */
  send(upload: UploadHandle<MediaItem>): void { this.sending.value = upload; }
  /** @internal */
  fail(problem: MediaProblem): void { this.trouble.value = problem; }
  /** @internal Stops whatever runs, and gives back the upload that has to leave the queue. */
  reset(): UploadHandle<MediaItem> | null {
    const upload = this.sending.value;
    this.work?.cancel();
    this.sending.value = null;
    this.trouble.value = null;
    return upload;
  }
}

export interface MediaAttachmentsConfig {
  scope: ViewModelScope;
  /** Asked for once there is a file to send. */
  uploads: () => ReturnType<CreateUploads>;
  /** Most files at once. */
  limit: number;
  prepare?: PrepareMedia;
}

/** Waits until an upload is over. null when it did not arrive. */
const resultOf = async (upload: UploadHandle<MediaItem>, signal: AbortSignal): Promise<MediaItem | null> => {
  for await (const status of snapshotFlow(() => upload.status, signal)) {
    if (status === "done" || status === "failed" || status === "cancelled") return upload.result;
  }
  return null;
};

/** Photos and videos chosen for a post or story. Each one is prepared and sent as soon as it is there. */
export class MediaAttachments {
  readonly limit: number;
  private readonly list = mutableStateOf<readonly Attachment[]>([]);
  private readonly refused = mutableStateOf<readonly RejectedMedia[]>([]);
  private readonly chosenQuality = mutableStateOf<ImagePresetName>(savedPhotoQuality());
  private readonly scope: ViewModelScope;
  private readonly openUploads: () => ReturnType<CreateUploads>;
  private readonly connected = mutableStateOf<MediaUploads | null>(null);
  private get uploads(): MediaUploads | null { return this.connected.value; }
  private isDisposed = false;
  private readonly prepare: PrepareMedia;
  private nextKey = 1;

  constructor({ scope, uploads, limit, prepare = prepareOnDevice }: MediaAttachmentsConfig) {
    this.scope = scope;
    this.openUploads = uploads;
    this.limit = limit;
    this.prepare = prepare;
  }

  /** What was cancelled in the list is gone, as if it had been removed. */
  get items(): readonly Attachment[] { return this.list.value.filter((a) => a.upload?.status !== "cancelled"); }
  /** Files that could not be added last time, to tell the person about. */
  get rejected(): State<readonly RejectedMedia[]> { return this.refused; }
  get quality(): State<ImagePresetName> { return this.chosenQuality; }

  /** Everything on its way, for one line about all of it. null before the first file. */
  get manager(): MediaUploads["manager"] | null { return this.connected.value?.manager ?? null; }

  add({ files, rejected }: PickedFiles): void {
    const room = Math.max(0, this.limit - this.items.length);
    const added = files.slice(0, room).map((file) => new Attachment(this.nextKey++, file));
    this.refused.value = [
      ...rejected.map(({ file, reason }) => ({ name: file.name, reason })),
      ...files.slice(room).map((file) => ({ name: file.name, reason: "count" as const })),
    ];
    this.list.value = [...this.items, ...added];
    for (const attachment of added) this.start(attachment);
  }

  /** Photos are sent again at the new size. Videos stay as they are. */
  chooseQuality(quality: ImagePresetName): void {
    if (quality === this.chosenQuality.value) return;
    this.chosenQuality.value = quality;
    for (const attachment of this.items) if (!attachment.isVideo) this.start(attachment);
  }

  /** For a file that could not be prepared. A failed upload has its own retry. */
  retry(attachment: Attachment): void {
    this.start(attachment);
  }
  remove(attachment: Attachment): void {
    this.stop(attachment);
    this.list.value = this.list.value.filter((a) => a !== attachment);
  }
  /** Another order, which is the one the post gets. */
  move(from: number, to: number): void {
    const items = [...this.items];
    const [moved] = items.splice(from, 1);
    if (moved) this.list.value = items.toSpliced(to, 0, moved);
  }
  clear(): void {
    for (const attachment of this.list.value) this.stop(attachment);
    this.list.value = [];
    this.refused.value = [];
  }
  /** For onCleared(). */
  dispose(): void {
    this.isDisposed = true;
    this.uploads?.manager.dispose();
    this.list.value = [];
  }

  private stop(attachment: Attachment): void {
    const upload = attachment.reset();
    if (upload) this.uploads?.manager.remove(upload);
  }
  /** Tried again for the next file when the code could not be downloaded. */
  private async connect(): Promise<MediaUploads> {
    const opened = this.uploads ?? await this.openUploads();
    // Two files can ask at the same moment, or the dialog can be gone by now.
    if ((this.uploads && this.uploads !== opened) || this.isDisposed) opened.manager.dispose();
    return this.connected.value ??= opened;
  }

  private start(attachment: Attachment): void {
    this.stop(attachment);
    attachment.begin(this.scope.launch(async (signal) => {
      try {
        const uploads = await this.connect();
        const send = attachment.isVideo ? await this.prepareVideo(attachment, uploads, signal) : await this.preparePhoto(attachment, uploads, signal);
        if (!signal.aborted) attachment.send(send());
      } catch (error) {
        if (!signal.aborted) attachment.fail(error instanceof MediaProblemError ? error.problem : "unreadable");
      }
    }));
  }

  private async preparePhoto(attachment: Attachment, uploads: MediaUploads, signal: AbortSignal): Promise<() => UploadHandle<MediaItem>> {
    const photo = await this.prepare.photo(attachment.file, this.chosenQuality.value, signal);
    return () => {
      // A HEIC photo can only be shown after this step.
      attachment.show(photo);
      return uploads.add(photo);
    };
  }

  /** The poster goes first, because the video names it when it is complete. */
  private async prepareVideo(attachment: Attachment, uploads: MediaUploads, signal: AbortSignal): Promise<() => UploadHandle<MediaItem>> {
    const { poster, durationMs, width, height } = await this.prepare.video(attachment.file, signal);
    const completion: UploadCompletion = { durationMs, width: width ?? undefined, height: height ?? undefined };
    if (poster && !signal.aborted) {
      attachment.show(poster);
      const upload = uploads.add(poster);
      completion.posterMediaId = (await resultOf(upload, signal))?.id ?? null;
      uploads.manager.remove(upload);
    }
    return () => uploads.add(attachment.file, completion);
  }
}
