import type { MediaKind } from "rukun-contract";

interface FileTypeInfo {
  kind: MediaKind;
  /** What the browser is told. Never taken from the uploader. */
  mimeType: string;
  /** Endings a download may keep. The first one is added when the original name has another. */
  endings: readonly string[];
}
const type = (kind: MediaKind, mimeType: string, ...endings: string[]): FileTypeInfo => ({ kind, mimeType, endings });

/** Everything that can be uploaded. The keys are also the endings of the stored files. */
export const FILE_TYPES = {
  jpg: type("image", "image/jpeg", "jpg", "jpeg"),
  png: type("image", "image/png", "png"),
  webp: type("image", "image/webp", "webp"),
  gif: type("image", "image/gif", "gif"),

  mp4: type("video", "video/mp4", "mp4", "m4v", "3gp"),
  mov: type("video", "video/quicktime", "mov", "qt"),
  webm: type("video", "video/webm", "webm"),
  mkv: type("video", "video/x-matroska", "mkv"),

  m4a: type("audio", "audio/mp4", "m4a", "m4b", "mp4"),
  weba: type("audio", "audio/webm", "weba", "webm"),
  mka: type("audio", "audio/x-matroska", "mka", "mkv"),
  ogg: type("audio", "audio/ogg", "ogg", "oga", "opus"),
  mp3: type("audio", "audio/mpeg", "mp3"),
  wav: type("audio", "audio/wav", "wav"),
  aac: type("audio", "audio/aac", "aac"),
  flac: type("audio", "audio/flac", "flac"),

  pdf: type("file", "application/pdf", "pdf"),
  docx: type("file", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "docx"),
  xlsx: type("file", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "xlsx"),
  pptx: type("file", "application/vnd.openxmlformats-officedocument.presentationml.presentation", "pptx"),
  odt: type("file", "application/vnd.oasis.opendocument.text", "odt"),
  ods: type("file", "application/vnd.oasis.opendocument.spreadsheet", "ods"),
  odp: type("file", "application/vnd.oasis.opendocument.presentation", "odp"),
  zip: type("file", "application/zip", "zip"),
  /** Word, Excel, and PowerPoint before 2007 share one container. */
  ole: type("file", "application/x-ole-storage", "doc", "xls", "ppt"),
  rtf: type("file", "application/rtf", "rtf"),
  txt: type("file", "text/plain; charset=utf-8", "txt", "csv", "tsv", "md", "log", "json", "srt", "ics", "vcf"),
} satisfies Record<string, FileTypeInfo>;
export type FileType = keyof typeof FILE_TYPES;

const ZIP_BASED: readonly FileType[] = ["zip", "docx", "xlsx", "pptx", "odt", "ods", "odp"];

export const isFileType = (value: string): value is FileType => Object.hasOwn(FILE_TYPES, value);
/** "text/plain; charset=utf-8" becomes "text/plain". */
export const baseMimeType = (value: string): string => value.split(";")[0].trim().toLowerCase();

/**
 * Whether content fits the type the browser announced. Browsers guess that type from the name, so sound inside a video
 * container and spreadsheets saved as text are fine, but a "picture" has to be a picture and a "PDF" a PDF.
 */
export const fitsAnnounced = (announced: string, found: FileType): boolean => {
  const { kind } = FILE_TYPES[found];
  if (!announced || announced === "application/octet-stream") return true;
  if (announced.startsWith("image/")) return kind === "image";
  if (announced.startsWith("video/") || announced.startsWith("audio/")) return kind === "video" || kind === "audio";
  if (announced === "application/pdf") return found === "pdf";
  if (/openxmlformats|opendocument|\bzip\b/.test(announced)) return ZIP_BASED.includes(found);
  if (announced === "text/plain") return found === "txt";
  return kind === "file";
};
