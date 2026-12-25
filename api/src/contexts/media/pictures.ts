import { readImageInfo, type ImageInfo } from "./image-info.ts";
import type { FileType } from "./content/file-types.ts";
import { stripMetadata } from "./strip-metadata.ts";

/** A tiny file can claim to be enormous, and every browser that shows it would run out of memory. */
const MAX_SIDE = 20_000;
const MAX_PIXELS = 120_000_000;

export interface Picture extends Pick<ImageInfo, "width" | "height"> {
  type: FileType;
  /** Without the place, camera, and time. */
  bytes: Uint8Array;
}

/** null when the bytes are not a usable picture. */
export const readPicture = (bytes: Uint8Array): Picture | null => {
  const info = readImageInfo(bytes);
  if (!info || info.width > MAX_SIDE || info.height > MAX_SIDE || info.width * info.height > MAX_PIXELS) return null;
  return { type: info.type === "jpeg" ? "jpg" : info.type, width: info.width, height: info.height, bytes: stripMetadata(bytes, info.type) };
};
