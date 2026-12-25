const MAX_RECENT = 8;

/** Remembered on this device only. */
export interface RecentSearches {
  load(): string[];
  save(searches: string[]): void;
}

/** Newest first, without repeats that only differ in upper or lower case. */
export const withRecent = (searches: string[], query: string): string[] => {
  const text = query.trim();
  if (!text) return searches;
  return [text, ...searches.filter((s) => s.toLowerCase() !== text.toLowerCase())].slice(0, MAX_RECENT);
};
export const withoutRecent = (searches: string[], text: string): string[] => searches.filter((s) => s !== text);
