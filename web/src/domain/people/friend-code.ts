import type { PersonCard } from "rukun-contract";

export const CODE_LENGTH = 8;
/** The page that shows one's own code and takes the one of somebody else. */
export const CODE_PAGE = "/friends/code";
/** What the server draws codes from: nothing that looks like something else. */
const LETTERS = /^[2-9A-HJKMNP-Z]+$/;

export type FoundByCode = { outcome: "found"; person: PersonCard } | { outcome: "unknown" } | { outcome: "too_many" };

/** Spaces, dashes, and small letters do not matter. null when this cannot be a code. */
export const cleanCode = (text: string): string | null => {
  const code = text.replace(/[\s-]/g, "").toUpperCase();
  return code.length === CODE_LENGTH && LETTERS.test(code) ? code : null;
};
/** "ABCD 2345", the way people read it out. */
export const spacedCode = (code: string): string => `${code.slice(0, CODE_LENGTH / 2)} ${code.slice(CODE_LENGTH / 2)}`;

/** What a scanned code holds, so the camera of the phone opens Rukun as well. */
export const codeAddress = (origin: string, code: string): string => `${origin}${CODE_PAGE}?code=${code}`;

/** The friend code in something that was scanned. Only addresses of Rukun itself count; everything else is somebody's idea of a joke. */
export const codeInAddress = (text: string, origin: string): string | null => {
  if (!URL.canParse(text)) return null;
  const address = new URL(text);
  if (address.origin !== origin || address.username || !address.pathname.endsWith(CODE_PAGE)) return null;
  return cleanCode(address.searchParams.get("code") ?? "");
};
