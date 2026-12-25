import { createRecentSearchesStorage } from "../data/search/recent-searches-storage.ts";
import { createSearchApiRepository } from "../data/search/search-api-repository.ts";
import type { SearchRepository } from "../domain/search/search.ts";
import { http } from "./network.ts";
import { relationships } from "./people.ts";

const api = createSearchApiRepository(http);

export const search: SearchRepository = {
  ...api,
  overview: (query, signal) => relationships.learn(() => api.overview(query, signal), (found) => found.people.items),
  people: (query, request) => relationships.learn(() => api.people(query, request), (page) => page.items),
  suggest: (query, signal) => relationships.learn(() => api.suggest(query, signal), (found) => found.people),
};
export const recentSearchesOf = createRecentSearchesStorage;
