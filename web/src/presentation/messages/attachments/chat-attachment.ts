import { mutableStateOf } from "compose-typescript";
import type { MediaKind } from "rukun-contract";
import { attachmentKind } from "../../../domain/messages/attachment-rules.ts";
import type { ChatMedia } from "../../../domain/messages/message-log.ts";
import type { FileDetails, FileTools } from "./file-tools.ts";

/** A file on this device that is going to be sent, with addresses to show it before that. */
export class ChatAttachment {
  readonly kind: MediaKind;
  /** null for documents, which have no preview. */
  readonly url: string | null;
  /** Settles once everything is known. Never fails: a file without details can be sent too. */
  readonly details: Promise<FileDetails>;
  private readonly known: { value: FileDetails };
  private readonly posterUrl = mutableStateOf<string | null>(null);
  private readonly controller = new AbortController();

  constructor(readonly id: number, readonly file: File, source: FileTools | FileDetails) {
    this.kind = attachmentKind(file);
    this.url = this.kind === "file" ? null : URL.createObjectURL(file);
    const isRead = !("readDetails" in source);
    this.known = mutableStateOf(isRead ? source : {});
    this.details = isRead ? Promise.resolve(source) : this.read(source);
  }

  private async read(tools: FileTools): Promise<FileDetails> {
    const { signal } = this.controller;
    const details = await tools.readDetails(this.kind, this.file, signal).catch(() => ({} as FileDetails));
    if (signal.aborted) return details;
    if (details.poster) this.posterUrl.value = URL.createObjectURL(details.poster);
    this.known.value = details;
    return details;
  }

  /** The way it looks in the conversation until the server has it. */
  get media(): ChatMedia {
    const { width = 0, height = 0, durationMs = null, waveform } = this.known.value;
    return {
      id: null, kind: this.kind, url: this.url ?? "", width, height, alt: "", posterUrl: this.posterUrl.value, durationMs, waveform,
      sizeBytes: this.file.size, fileName: this.file.name, mimeType: this.file.type,
    };
  }

  /** Gives back the memory of the previews. */
  dispose(): void {
    this.controller.abort();
    for (const url of [this.url, this.posterUrl.value]) if (url) URL.revokeObjectURL(url);
  }
}
