import type { ManagedMemberSort } from "rukun-contract";
import { parseCursor, parseLimit } from "../../shared/http/cursor.ts";
import { idParam, Reply, type Routes } from "../../shared/http/endpoint.ts";
import { readIds, readOption, readPage } from "../../shared/http/query.ts";
import { readQuery } from "../search/like.ts";
import type { MemberQuery } from "./repository.ts";
import type { GroupCareService } from "./service.ts";

const readMembers = (query: URLSearchParams): Omit<MemberQuery, "groupId"> => {
  const sort = readOption<ManagedMemberSort>(query, "sort", ["joined", "name", "posts", "reports"]);
  return {
    sort, search: readQuery(query.get("query")),
    role: readOption(query, "role", ["all", "admin", "member"]),
    // The start of the alphabet first, but the newest and the most first.
    direction: readOption(query, "direction", sort === "name" ? ["asc", "desc"] : ["desc", "asc"]),
    page: readPage(query), pageSize: parseLimit(query.get("pageSize"), 20, 100),
  };
};
const paging = (query: URLSearchParams) => [parseCursor(query.get("cursor")), parseLimit(query.get("limit"), 20)] as const;

export const groupCareRoutes = (service: GroupCareService, limitReports: (key: string) => void): Routes => ({
  "PATCH /api/groups/:slug": async ({ viewerId, params, json }) => service.update(params.slug, viewerId, await json()),
  "GET /api/groups/:slug/managed-members": ({ viewerId, params, query }) => service.members(params.slug, viewerId, readMembers(query)),
  "PATCH /api/groups/:slug/managed-members": async ({ viewerId, params, query, json }) => service.setAdmin(params.slug, viewerId, readIds(query), await json()),
  "DELETE /api/groups/:slug/managed-members": ({ viewerId, params, query }) => service.removeMembers(params.slug, viewerId, readIds(query)),
  "GET /api/groups/:slug/reports": ({ viewerId, params, query }) =>
    service.reports(params.slug, viewerId, readOption(query, "status", ["open", "closed"]) === "open", ...paging(query)),
  "GET /api/groups/:slug/reports/count": ({ viewerId, params }) => service.countOpen(params.slug, viewerId),
  "PUT /api/groups/:slug/reports/:id": async ({ viewerId, params, json }) => service.decide(params.slug, viewerId, idParam(params), await json()),
  "GET /api/groups/:slug/log": ({ viewerId, params, query }) => service.log(params.slug, viewerId, ...paging(query)),
  "POST /api/posts/:id/reports": async ({ viewerId, params, json }) => {
    limitReports(String(viewerId));
    service.report(idParam(params), viewerId, await json());
    return new Reply(201, null);
  },
});
