import type { GroupSummary, Page, PersonCard, Post, SearchResults } from "rukun-contract";
import type { PageRequest } from "../people/people.ts";

export interface SearchSuggestions {
  people: PersonCard[];
  groups: GroupSummary[];
}
export interface SearchRepository {
  /** The start of every kind of result. */
  overview(query: string, signal?: AbortSignal): Promise<SearchResults>;
  people(query: string, request: PageRequest): Promise<Page<PersonCard>>;
  groups(query: string, request: PageRequest): Promise<Page<GroupSummary>>;
  posts(query: string, request: PageRequest): Promise<Page<Post>>;
  suggest(query: string, signal?: AbortSignal): Promise<SearchSuggestions>;
}

export const SEARCH_TYPES = ["all", "people", "groups", "posts"] as const;
export type SearchType = (typeof SEARCH_TYPES)[number];

/** Reads ?type= of the search page; anything unknown means everything. */
export const toSearchType = (value: string | null): SearchType => SEARCH_TYPES.find((t) => t === value) ?? "all";

/** Address of the search page. */
export const searchPath = (query: string, type: SearchType = "all"): string =>
  `/search?${new URLSearchParams({ q: query, ...(type !== "all" && { type }) })}`;
