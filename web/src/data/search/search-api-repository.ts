import type { HttpClient } from "compose-typescript/network";
import type { GroupSummary, Page, PersonCard, Post, SearchResults } from "rukun-contract";
import type { PageRequest } from "../../domain/people/people.ts";
import type { SearchRepository, SearchSuggestions } from "../../domain/search/search.ts";

export const createSearchApiRepository = (http: HttpClient): SearchRepository => {
  const page = <T>(kind: string, q: string, { cursor, signal }: PageRequest) => http.get<Page<T>>(`/api/search/${kind}`, { query: { q, cursor }, signal });
  return {
    overview: (q, signal) => http.get<SearchResults>("/api/search", { query: { q }, signal }),
    people: (q, request) => page<PersonCard>("people", q, request),
    groups: (q, request) => page<GroupSummary>("groups", q, request),
    posts: (q, request) => page<Post>("posts", q, request),
    suggest: (q, signal) => http.get<SearchSuggestions>("/api/search/suggestions", { query: { q }, signal }),
  };
};
