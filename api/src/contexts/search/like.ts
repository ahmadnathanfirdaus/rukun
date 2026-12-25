const MAX_QUERY_LENGTH = 100;

/** Search text as typed, with extra spaces removed. */
export const readQuery = (value: string | null): string => (value ?? "").trim().replace(/\s+/g, " ").slice(0, MAX_QUERY_LENGTH);

/** Makes %, _ and \ ordinary characters. Use with LIKE ... ESCAPE '\'. */
const escapeLike = (text: string): string => text.replace(/[\\%_]/g, "\\$&");

export const prefixPattern = (text: string): string => `${escapeLike(text)}%`;
export const containsPattern = (text: string): string => `%${escapeLike(text)}%`;
/** Matches the start of any word after the first one. */
export const laterWordPattern = (text: string): string => `% ${escapeLike(text)}%`;
