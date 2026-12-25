import type { ImagePresetName } from "compose-typescript/image";
import type { MediaKind } from "rukun-contract";
import { MAX_BYTES } from "../../../domain/messages/attachment-rules.ts";
import { preparePhoto } from "../../shared/photo-quality.ts";
import { AttachmentError, type AttachmentProblem } from "./attachment-error.ts";

/** What this device can tell about a file. Everything is optional: the file is sent without it as well. */
export interface FileDetails {
  width?: number;
  height?: number;
  durationMs?: number | null;
  waveform?: number[];
  /** A frame of a video. */
  poster?: File | null;
}
/** The work on files that needs the browser, so tests can do without it. */
export interface FileTools {
  readDetails(kind: MediaKind, file: File, signal: AbortSignal): Promise<FileDetails>;
  preparePicture(file: File, quality: ImagePresetName, signal: AbortSignal): Promise<File>;
}

const PROBLEMS: Partial<Record<string, AttachmentProblem>> = { unsupported: "unreadable", decode: "unreadable", "too-large": "too_large" };

export const browserFileTools: FileTools = {
  readDetails: async (kind, file, signal) => {
    // Each brings a lot of code, for something few messages need.
    if (kind === "video") return (await import("./read-video.ts")).readVideo(file, signal);
    if (kind === "audio") return (await import("./read-audio.ts")).readAudio(file, signal);
    return {};
  },
  preparePicture: async (file, quality, signal) => {
    try {
      // Few browsers and no server of ours read AVIF, so it is always written again.
      const isAvif = /avif/i.test(file.type) || /\.avif$/i.test(file.name);
      const picture = await preparePhoto(file, isAvif && quality === "original" ? "high" : quality, signal);
      if (picture.size <= MAX_BYTES.image) return picture;
      // An untouched photo can be more than the server takes. A little smaller is better than not at all.
      const smaller = await preparePhoto(file, "high", signal);
      if (smaller.size <= MAX_BYTES.image) return smaller;
    } catch (e) {
      const problem = PROBLEMS[(e as { kind?: string } | null)?.kind ?? ""];
      throw problem ? new AttachmentError(problem) : e;
    }
    throw new AttachmentError("too_large");
  },
};
