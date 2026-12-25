import { inspectFrames, inspectOgg, inspectWav } from "./audio.ts";
import { inspectPdf, inspectText, inspectZip } from "./documents.ts";
import type { FileSource } from "./file-source.ts";
import type { FileType } from "./file-types.ts";
import { inspectMatroska } from "./matroska.ts";
import { inspectMp4 } from "./mp4.ts";

/** What a file turned out to be. Dimensions and duration are set when the container mentions them. */
export interface Content {
  type: FileType;
  width?: number;
  height?: number;
  durationMs?: number;
}

/** Boxes that open an MP4 or an older QuickTime file. */
const MP4_START = new Set(["ftyp", "moov", "mdat", "wide", "free", "skip"]);

const recognize = async (file: FileSource): Promise<Content | null> => {
  const head = await file.read(0, 16);
  const text = head.toString("latin1");
  if (text.startsWith("\xff\xd8\xff")) return { type: "jpg" };
  if (text.startsWith("\x89PNG\r\n\x1a\n")) return { type: "png" };
  if (/^GIF8[79]a/.test(text)) return { type: "gif" };
  if (text.startsWith("RIFF") && text.slice(8, 12) === "WEBP") return { type: "webp" };
  if (text.startsWith("RIFF") && text.slice(8, 12) === "WAVE") return inspectWav(file);
  if (text.startsWith("\x1a\x45\xdf\xa3")) return inspectMatroska(file);
  if (text.startsWith("OggS")) return inspectOgg(file);
  if (text.startsWith("%PDF-")) return inspectPdf(file);
  if (text.startsWith("PK\x03\x04") || text.startsWith("PK\x05\x06")) return inspectZip(file);
  if (text.startsWith("\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1")) return { type: "ole" };
  if (text.startsWith("{\\rtf")) return { type: "rtf" };
  // Ordinary text can have "free" or "wide" in that place too, so a mismatch is not the end.
  const film = MP4_START.has(text.slice(4, 8)) ? await inspectMp4(file) : null;
  return film ?? (await inspectFrames(file)) ?? inspectText(file);
};

/**
 * Decides what a file is by looking at its content, never at its name or announced type. null when it is damaged or not
 * one of the welcome types. Pictures are only recognized here; reading and cleaning them is up to the caller.
 * Videos and MP4 audio lose their descriptions along the way, see `inspectMp4` and `inspectMatroska`.
 */
export const inspectContent = async (file: FileSource): Promise<Content | null> => {
  try {
    return await recognize(file);
  } catch (error) {
    // Numbers in the file pointed outside of it.
    if (error instanceof RangeError) return null;
    throw error;
  }
};
