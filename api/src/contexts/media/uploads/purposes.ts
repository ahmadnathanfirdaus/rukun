import type { MediaKind, UploadPurpose } from "rukun-contract";

/** What fits where. How large each kind may be is in config.ts. */
export const PURPOSES: Record<UploadPurpose, readonly MediaKind[]> = {
  post: ["image", "video"],
  message: ["image", "video", "audio", "file"],
  listing: ["image"],
  avatar: ["image"],
  cover: ["image"],
  story: ["image", "video"],
};
export const PURPOSE_NAMES = Object.keys(PURPOSES) as UploadPurpose[];

/** Pages, drawings with scripts, and scripts themselves are refused before a single byte is sent. */
const ACTIVE = /^(?:text|application)\/(?:html|xml|xslt|(?:x-)?(?:java|ecma|type|live)script|x-(?:httpd-)?php|x-sh)$|\+xml$/;
export const isActiveType = (mimeType: string): boolean => ACTIVE.test(mimeType);

/** Judged by the announced type, which the content has to confirm later. null when the browser did not know it either. */
export const announcedKind = (mimeType: string): MediaKind | null => {
  if (!mimeType || mimeType === "application/octet-stream") return null;
  const [family] = mimeType.split("/");
  return family === "image" || family === "video" || family === "audio" ? family : "file";
};
