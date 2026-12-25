import type { GroupSummary, Page, PersonCard, Post, SearchResults } from "rukun-contract";
import { toPage, type Cursor } from "../../shared/http/cursor.ts";
import type { Dependencies as AppDependencies } from "../../shared/module.ts";
import type { LoadCards } from "../friends/person-cards.ts";
import type { FoundRow, SearchRepository } from "./repository.ts";

/** What fits above each other on the first page of results. */
const OVERVIEW = { people: 5, groups: 5, posts: 10 };
const SUGGESTIONS = { people: 6, groups: 3 };

interface Dependencies extends Pick<AppDependencies, "hydratePosts" | "summarizeGroups"> {
  repository: SearchRepository;
  loadCards: LoadCards;
}

export const createSearchService = ({ repository, loadCards, hydratePosts, summarizeGroups }: Dependencies) => {
  /** One row more than asked for tells whether there is a next page. Nothing matches an empty text. */
  const pageOf = <T>(text: string, limit: number, find: (limit: number) => FoundRow[], load: (ids: number[]) => T[]): Page<T> =>
    toPage(text ? find(limit + 1) : [], limit, (row) => ({ at: row.rank, id: row.id }), (rows) => load(rows.map((r) => r.id)));

  const people = (text: string, viewerId: number, cursor: Cursor | null, limit: number): Page<PersonCard> =>
    pageOf(text, limit, (n) => repository.people(text, viewerId, cursor, n), (ids) => loadCards(ids, viewerId));
  const groups = (text: string, viewerId: number, cursor: Cursor | null, limit: number): Page<GroupSummary> =>
    pageOf(text, limit, (n) => repository.groups(text, cursor, n), (ids) => summarizeGroups(ids, viewerId));
  const posts = (text: string, viewerId: number, cursor: Cursor | null, limit: number): Page<Post> =>
    pageOf(text, limit, (n) => repository.posts(text, viewerId, cursor, n), (ids) => hydratePosts(ids, viewerId));

  return {
    people, groups, posts,
    overview: (text: string, viewerId: number): SearchResults => ({
      people: people(text, viewerId, null, OVERVIEW.people),
      groups: groups(text, viewerId, null, OVERVIEW.groups),
      posts: posts(text, viewerId, null, OVERVIEW.posts),
    }),
    suggest: (text: string, viewerId: number): { people: PersonCard[]; groups: GroupSummary[] } => ({
      people: people(text, viewerId, null, SUGGESTIONS.people).items,
      groups: groups(text, viewerId, null, SUGGESTIONS.groups).items,
    }),
  };
};
export type SearchService = ReturnType<typeof createSearchService>;
