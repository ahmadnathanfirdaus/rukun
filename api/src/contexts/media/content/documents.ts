import type { Content } from "./inspect.ts";
import type { FileSource } from "./file-source.ts";
import type { FileType } from "./file-types.ts";

export const inspectPdf = async (file: FileSource): Promise<Content | null> => {
  const tail = await file.read(Math.max(0, file.size - 2048), 2048);
  return /^%PDF-\d/.test((await file.read(0, 8)).toString("latin1")) && tail.includes("%%EOF") ? { type: "pdf" } : null;
};

const END_BYTES = 22;
const MAX_COMMENT_BYTES = 65_535;
const MAX_DIRECTORY_BYTES = 8 * 1024 * 1024;
const OPEN_DOCUMENT: Record<string, FileType> = {
  "application/vnd.oasis.opendocument.text": "odt",
  "application/vnd.oasis.opendocument.spreadsheet": "ods",
  "application/vnd.oasis.opendocument.presentation": "odp",
};

/** Office files are ZIP archives. What is inside tells which one; anything else is served as a plain archive. */
export const inspectZip = async (file: FileSource): Promise<Content | null> => {
  const tail = await file.read(Math.max(0, file.size - END_BYTES - MAX_COMMENT_BYTES), END_BYTES + MAX_COMMENT_BYTES);
  const end = tail.lastIndexOf("PK\x05\x06", tail.length - END_BYTES, "latin1");
  if (end < 0) return null; // cut off
  const [size, start] = [tail.readUInt32LE(end + 12), tail.readUInt32LE(end + 16)];
  // Very large archives keep these numbers elsewhere. They cannot be office files of an acceptable size.
  if (size === 0xffffffff || start === 0xffffffff || size > MAX_DIRECTORY_BYTES) return { type: "zip" };
  if (start + size > file.size) return null;

  const first = await file.read(0, 30 + 8 + 80);
  if (first.length > 30 && first.toString("latin1", 30, 38) === "mimetype") {
    const mimeType = first.toString("latin1", 38 + first.readUInt16LE(28), 38 + first.readUInt16LE(28) + first.readUInt32LE(18));
    return { type: OPEN_DOCUMENT[mimeType] ?? "zip" };
  }
  const names = new Set<string>();
  const directory = await file.read(start, size);
  for (let offset = 0; offset + 46 <= directory.length && directory.toString("latin1", offset, offset + 4) === "PK\x01\x02"; ) {
    const nameBytes = directory.readUInt16LE(offset + 28);
    names.add(directory.toString("latin1", offset + 46, offset + 46 + nameBytes));
    offset += 46 + nameBytes + directory.readUInt16LE(offset + 30) + directory.readUInt16LE(offset + 32);
  }
  if (!names.has("[Content_Types].xml")) return { type: "zip" };
  // Files with macros have an ending of their own and are not passed off as harmless ones.
  if ([...names].some((n) => n.endsWith("vbaProject.bin"))) return { type: "zip" };
  if (names.has("word/document.xml")) return { type: "docx" };
  if (names.has("xl/workbook.xml")) return { type: "xlsx" };
  if (names.has("ppt/presentation.xml")) return { type: "pptx" };
  return { type: "zip" };
};

const STEP_BYTES = 256 * 1024;
/** Tab, line feed, form feed, carriage return, and escape are the only control characters found in real text. */
const BINARY = /[\x00-\x08\x0b\x0e-\x1a\x1c-\x1f\x7f]/;
/** Anything that starts like a page, a drawing, or a script. */
const ACTIVE = /^\s*(?:<[a-z!?/%]|#!)/i;

/** UTF-8 text from start to end that no browser would take for a page. */
export const inspectText = async (file: FileSource): Promise<Content | null> => {
  const decoder = new TextDecoder("utf-8", { fatal: true });
  /** Everything up to the first character that is not a space. */
  let opening = "";
  try {
    for (let offset = 0; offset < file.size; offset += STEP_BYTES) {
      const text = decoder.decode(await file.read(offset, STEP_BYTES), { stream: offset + STEP_BYTES < file.size });
      if (BINARY.test(text)) return null;
      if (opening.length < 2) opening = (opening + text).trimStart().slice(0, 16);
    }
  } catch (error) {
    if (error instanceof TypeError || error instanceof RangeError) return null; // not UTF-8
    throw error;
  }
  return ACTIVE.test(opening) ? null : { type: "txt" };
};
