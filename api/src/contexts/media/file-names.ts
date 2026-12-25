import { FILE_TYPES, type FileType } from "./content/file-types.ts";

const MAX_LENGTH = 120;
const WINDOWS_DEVICE = /^(?:con|prn|aux|nul|com\d|lpt\d)(?=\.|$)/i;

/**
 * A name that is safe to save on any system and tells the truth about the content: "invoice.pdf.exe" that turned out
 * to be text becomes "invoice.pdf.exe.txt". Characters that reverse the writing direction are removed, because they can hide an ending.
 */
export const safeFileName = (original: string | null, type: FileType): string => {
  const { endings } = FILE_TYPES[type];
  const cleaned = (original ?? "")
    .replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cs}\p{Zl}\p{Zp}]/gu, "")
    .replace(/[/\\:*?"<>|]/g, "_")
    .replace(/\s+/g, " ")
    .replace(/^[.\s]+|[.\s]+$/g, "")
    .replace(WINDOWS_DEVICE, "_$&");
  const dot = cleaned.lastIndexOf(".");
  const ending = dot > 0 ? cleaned.slice(dot + 1).toLowerCase() : "";
  const isHonest = (endings as readonly string[]).includes(ending);
  const base = [...(isHonest ? cleaned.slice(0, dot) : cleaned)].slice(0, MAX_LENGTH).join("").trim() || "file";
  return `${base}.${isHonest ? ending : endings[0]}`;
};
