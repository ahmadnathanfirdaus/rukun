import { parseCursor, parseLimit } from "../../shared/http/cursor.ts";
import type { Routes } from "../../shared/http/endpoint.ts";
import { readQuery } from "./like.ts";
import type { SearchService } from "./service.ts";

const PAGE_SIZE = 20;

const textOf = (query: URLSearchParams): string => readQuery(query.get("q"));
const paging = (query: URLSearchParams) => [parseCursor(query.get("cursor")), parseLimit(query.get("limit"), PAGE_SIZE)] as const;

export const searchRoutes = (service: SearchService): Routes => ({
  "GET /api/search": ({ query, viewerId }) => service.overview(textOf(query), viewerId),
  "GET /api/search/people": ({ query, viewerId }) => service.people(textOf(query), viewerId, ...paging(query)),
  "GET /api/search/groups": ({ query, viewerId }) => service.groups(textOf(query), viewerId, ...paging(query)),
  "GET /api/search/posts": ({ query, viewerId }) => service.posts(textOf(query), viewerId, ...paging(query)),
  "GET /api/search/suggestions": ({ query, viewerId }) => service.suggest(textOf(query), viewerId),
});
