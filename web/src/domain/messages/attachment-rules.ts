import type { MediaKind } from "rukun-contract";

const MB = 1024 * 1024;

export const MAX_ATTACHMENTS = 10;
/** The limits of the server. Pictures are made smaller before they leave, so theirs is checked after that. */
export const MAX_BYTES: Record<MediaKind, number> = { image: 10 * MB, video: 200 * MB, audio: 25 * MB, file: 25 * MB };

const PICTURES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif", "image/heic", "image/heif"];
/** Browsers often leave the type of these empty, so they are recognized by name. */
const DOCUMENTS = [
  ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx", ".odt", ".ods", ".odp", ".rtf", ".txt", ".csv", ".tsv", ".md", ".log", ".json",
  ".srt", ".ics", ".vcf", ".zip",
];

export const PICTURE_ACCEPT: readonly string[] = [...PICTURES, "video/*"];
export const FILE_ACCEPT: readonly string[] = ["audio/*", ...DOCUMENTS];
/** For files that were dropped or pasted. */
export const ATTACHMENT_ACCEPT: readonly string[] = [...PICTURE_ACCEPT, ...FILE_ACCEPT];

const KIND_BY_ENDING: Record<string, MediaKind> = { heic: "image", heif: "image", avif: "image", mkv: "video" };

/** How a file is shown and sent. The server looks at the content itself. */
export const attachmentKind = ({ name, type }: { name: string; type: string }): MediaKind => {
  const [family] = type.toLowerCase().split("/");
  if (family === "image" || family === "video" || family === "audio") return family;
  return (!type && KIND_BY_ENDING[name.split(".").at(-1)!.toLowerCase()]) || "file";
};
