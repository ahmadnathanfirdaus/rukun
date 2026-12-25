import type { ImagePresetName } from "compose-typescript/image";
import { captureFrame, checkVideo } from "compose-typescript/video";
import { PHOTO_LIMIT_BYTES, VIDEO_LIMIT_BYTES, VIDEO_TYPES } from "../../../domain/posts/media.ts";
import { preparePhoto } from "../../shared/photo-quality.ts";

/** Why a file cannot be sent. The person has to choose another one, or a lower quality. */
export type MediaProblem = "type" | "size" | "count" | "folder" | "unreadable" | "photo_size";
export class MediaProblemError extends Error {
  constructor(readonly problem: MediaProblem, options?: ErrorOptions) {
    super(`The file cannot be sent: ${problem}.`, options);
    this.name = "MediaProblemError";
  }
}

export interface PreparedVideo {
  /** null when this browser cannot open the video. Others may well play it. */
  poster: File | null;
  durationMs: number | null;
  width: number | null;
  height: number | null;
}
/** What happens to a file on this device before it is sent. Tests bring their own, because it needs a real browser. */
export interface PrepareMedia {
  photo(file: File, quality: ImagePresetName, signal: AbortSignal): Promise<File>;
  video(file: File, signal: AbortSignal): Promise<PreparedVideo>;
}

export const prepareOnDevice: PrepareMedia = {
  photo: async (file, quality, signal) => {
    let photo: File;
    try {
      photo = await preparePhoto(file, quality, signal);
    } catch (cause) {
      signal.throwIfAborted();
      throw new MediaProblemError("unreadable", { cause });
    }
    if (photo.size > PHOTO_LIMIT_BYTES) throw new MediaProblemError("photo_size");
    return photo;
  },
  video: async (file, signal) => {
    const { problem, info } = await checkVideo(file, { accept: VIDEO_TYPES, maxBytes: VIDEO_LIMIT_BYTES }, { signal });
    if (problem) throw new MediaProblemError(problem === "size" ? "size" : "type");
    // Posts are shown without a poster too, so a video that gives no picture is still welcome.
    const poster = info?.canPlay ? await captureFrame(file, undefined, { signal }).catch(() => null) : null;
    signal.throwIfAborted();
    return { poster, durationMs: info?.durationMs ?? null, width: info?.width ?? null, height: info?.height ?? null };
  },
};
