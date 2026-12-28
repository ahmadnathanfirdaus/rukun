import { storedStateOf } from "compose-typescript/storage";
import type { RecentSearches } from "../../domain/search/recent-searches.ts";

const readTexts = (stored: unknown): string[] => (Array.isArray(stored) ? stored.filter((s) => typeof s === "string") : []);

/** One list per person, so a shared computer does not show the searches of someone else. */
export const createRecentSearchesStorage = (userId: number): RecentSearches => {
  const searches = storedStateOf<string[]>(`recent-searches:${userId}`, [], { schema: readTexts, oldKey: `rukun-recent-searches:${userId}` });
  return {
    load: () => searches.value,
    save: (next) => { searches.value = next; },
  };
};
