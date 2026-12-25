import { parseCursor, parseLimit } from "../../shared/http/cursor.ts";
import { idParam, Reply, type Routes } from "../../shared/http/endpoint.ts";
import type { GroupService } from "./service.ts";

export const groupRoutes = (service: GroupService): Routes => ({
  "GET /api/groups": ({ viewerId, query }) =>
    service.list(
      viewerId, query.get("filter") === "mine" ? "mine" : "discover", query.get("category") || null,
      parseCursor(query.get("cursor")), parseLimit(query.get("limit"), 12),
    ),
  "POST /api/groups": async ({ viewerId, json }) => new Reply(201, service.create(viewerId, await json())),
  "GET /api/groups/:slug": ({ viewerId, params }) => service.find(params.slug, viewerId),
  "GET /api/groups/:slug/members": ({ viewerId, params, query }) =>
    service.members(params.slug, viewerId, parseCursor(query.get("cursor")), parseLimit(query.get("limit"), 30)),
  "GET /api/groups/:slug/requests": ({ viewerId, params }) => service.requests(params.slug, viewerId),
  "PUT /api/groups/:slug/requests/:userId": ({ viewerId, params }) => service.answer(params.slug, viewerId, idParam(params, "userId"), true),
  "DELETE /api/groups/:slug/requests/:userId": ({ viewerId, params }) => service.answer(params.slug, viewerId, idParam(params, "userId"), false),
  "PUT /api/groups/:slug/membership": ({ viewerId, params }) => service.join(params.slug, viewerId),
  "DELETE /api/groups/:slug/membership": ({ viewerId, params }) => service.leave(params.slug, viewerId),
});
