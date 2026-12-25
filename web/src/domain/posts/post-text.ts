export type TextPart = { kind: "text" | "link" | "hashtag"; text: string };

const PATTERN = /https?:\/\/[^\s<>"]+|(?<![\p{L}\p{N}_&/])#[\p{L}\p{N}_]+/gu;
const FOLD_LENGTH = 420;
const FOLD_LINES = 7;

/** Splits text into plain parts, web addresses, and hashtags. */
export const splitText = (text: string): TextPart[] => {
  const parts: TextPart[] = [];
  let at = 0;
  for (const match of text.matchAll(PATTERN)) {
    // Punctuation after an address belongs to the sentence.
    const found = match[0].startsWith("#") ? match[0] : match[0].replace(/[.,;:!?)\]}'"]+$/, "");
    if (match.index > at) parts.push({ kind: "text", text: text.slice(at, match.index) });
    parts.push({ kind: found.startsWith("#") ? "hashtag" : "link", text: found });
    at = match.index + found.length;
  }
  if (at < text.length) parts.push({ kind: "text", text: text.slice(at) });
  return parts;
};

/** The beginning of a long text, cut between words. null when the text is short enough to show in full. */
export const foldText = (text: string): string | null => {
  const lines = text.split("\n");
  const byLines = lines.slice(0, FOLD_LINES).join("\n");
  if (byLines.length <= FOLD_LENGTH) return lines.length > FOLD_LINES ? byLines : null;
  const cut = byLines.slice(0, FOLD_LENGTH);
  return cut.replace(/\s+\S*$/, "");
};
