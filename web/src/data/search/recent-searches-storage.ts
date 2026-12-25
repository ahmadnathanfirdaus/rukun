import type { RecentSearches } from "../../domain/search/recent-searches.ts";

/** One list per person, so a shared computer does not show the searches of someone else. */
export const createRecentSearchesStorage = (userId: number): RecentSearches => {
  const key = `rukun-recent-searches:${userId}`;
  return {
    load: () => {
      try {
        const saved: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
        return Array.isArray(saved) ? saved.filter((s) => typeof s === "string") : [];
      } catch {
        return []; // blocked or damaged storage only means there is no history
      }
    },
    save: (searches) => {
      try {
        localStorage.setItem(key, JSON.stringify(searches));
      } catch {
        // Searching still works without a history.
      }
    },
  };
};
