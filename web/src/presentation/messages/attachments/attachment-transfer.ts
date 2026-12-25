import { mutableStateOf, snapshotFlow } from "compose-typescript";
import type { UploadHandle } from "compose-typescript/files";
import type { ImagePresetName } from "compose-typescript/image";
import type { MediaItem, UploadCompletion } from "rukun-contract";
import type { MediaUploads } from "../../../di/uploads.ts";
import { problemOf, type AttachmentProblem } from "./attachment-error.ts";
import type { ChatAttachment } from "./chat-attachment.ts";
import type { FileTools } from "./file-tools.ts";

export interface TransferConfig {
  attachment: ChatAttachment;
  quality: ImagePresetName;
  /** Its code is only downloaded for the first file. */
  uploads: () => Promise<MediaUploads>;
  tools: FileTools;
}

/** Brings one attachment to the server: makes it ready, sends the poster of a video, and then the file. */
export class AttachmentTransfer {
  private readonly main = mutableStateOf<UploadHandle<MediaItem> | null>(null);
  private readonly trouble = mutableStateOf<AttachmentProblem | null>(null);
  private readonly controller = new AbortController();
  /** Kept after success, so sending the message again does not send the file again. */
  private item: MediaItem | null = null;
  private uploads: MediaUploads | null = null;

  constructor(private readonly config: TransferConfig) {}

  get attachment(): ChatAttachment { return this.config.attachment; }
  /** null while the file is still being prepared on this device. */
  get upload(): UploadHandle<MediaItem> | null { return this.main.value; }
  /** Set when another try would fail the same way. */
  get problem(): AttachmentProblem | null { return this.trouble.value; }
  get isCancelled(): boolean { return this.controller.signal.aborted; }

  /** Call it again after a failure: the upload then goes on where it stopped. */
  async run(): Promise<MediaItem> {
    if (this.item) return this.item;
    try {
      const uploads = (this.uploads ??= await this.config.uploads());
      this.controller.signal.throwIfAborted();
      const upload = this.main.value;
      if (upload) upload.retry();
      else this.main.value = await this.start(uploads);
      this.item = await this.resultOf(this.main.value!);
      uploads.manager.remove(this.main.value!);
      return this.item;
    } catch (e) {
      this.trouble.value = problemOf(e);
      throw e;
    }
  }
  /** Stops for good, and deletes what the server already has. */
  cancel(): void {
    this.controller.abort();
    if (this.main.value) this.uploads?.manager.remove(this.main.value);
  }

  private async start(uploads: MediaUploads): Promise<UploadHandle<MediaItem>> {
    const { attachment, quality, tools } = this.config;
    const { signal } = this.controller;
    if (attachment.kind === "image") {
      const picture = await tools.preparePicture(attachment.file, quality, signal);
      signal.throwIfAborted();
      return uploads.add(picture);
    }
    const { poster, width, height, durationMs, waveform } = await attachment.details;
    const posterMediaId = poster ? await this.sendPoster(poster, uploads) : null;
    signal.throwIfAborted();
    const completion: UploadCompletion = {
      ...(durationMs && { durationMs }), ...(width && height && { width, height }), ...(posterMediaId && { posterMediaId }), ...(waveform && { waveform }),
    };
    return uploads.add(attachment.file, completion);
  }

  /** A video without a poster still plays, so a failure here does not stop it. */
  private async sendPoster(poster: File, { manager, add }: MediaUploads): Promise<number | null> {
    const upload = add(poster);
    try {
      return (await this.resultOf(upload)).id;
    } catch {
      return null;
    } finally {
      manager.remove(upload);
    }
  }

  private async resultOf(upload: UploadHandle<MediaItem>): Promise<MediaItem> {
    const { signal } = this.controller;
    for await (const status of snapshotFlow(() => upload.status, signal)) {
      if (status === "done") return upload.result!;
      if (status === "failed") throw upload.error ?? new Error("The upload failed.");
      if (status === "cancelled") break;
    }
    throw new DOMException("The upload was cancelled.", "AbortError");
  }
}
