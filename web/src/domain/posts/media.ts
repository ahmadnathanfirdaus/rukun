import type { MediaItem } from "rukun-contract";

const MB = 1024 * 1024;

/** What the server takes. A photo only has to fit after it was made smaller. */
export const PHOTO_LIMIT_BYTES = 10 * MB;
export const VIDEO_LIMIT_BYTES = 200 * MB;
/** Some browsers do not know the type of these videos, so the ending of the name counts as well. */
export const VIDEO_TYPES = [
  "video/mp4", "video/quicktime", "video/webm", "video/x-matroska", "video/x-m4v", "video/3gpp", ".mov", ".mkv", ".m4v", ".3gp",
];
export const POST_MEDIA_TYPES = ["image/*", ...VIDEO_TYPES];

/** What people can choose. Photos over the limit of the server still come through, because they are made smaller first. */
export const MEDIA_CHOICE = { accept: POST_MEDIA_TYPES, maxBytes: VIDEO_LIMIT_BYTES };

/** Width divided by height. Files without a known size count as landscape. */
export const ratioOf = ({ width, height }: Pick<MediaItem, "width" | "height">): number => (width && height ? width / height : 16 / 9);
