import { captureFrame, checkVideo } from "compose-typescript/video";
import type { FileDetails } from "./file-tools.ts";

/** Size, length, and a still picture. */
export const readVideo = async (file: File, signal: AbortSignal): Promise<FileDetails> => {
  const { info } = await checkVideo(file, {}, { signal });
  const poster = info?.canPlay ? await captureFrame(file, undefined, { signal }).catch(() => null) : null;
  return { width: info?.width ?? undefined, height: info?.height ?? undefined, durationMs: info?.durationMs, poster };
};
