import { parseCursor, parseLimit } from "../../shared/http/cursor.ts";
import { idParam, Reply, type Routes } from "../../shared/http/endpoint.ts";
import type { PageRequest, PostService } from "./service.ts";

const pageOf = (query: URLSearchParams): PageRequest => ({ cursor: parseCursor(query.get("cursor")), limit: parseLimit(query.get("limit")) });

export const postRoutes = (service: PostService): Routes => ({
  "GET /api/feed": ({ viewerId, query }) => service.feed(viewerId, pageOf(query)),
  "GET /api/saved": ({ viewerId, query }) => service.saved(viewerId, pageOf(query)),
  "GET /api/users/:username/posts": ({ viewerId, params, query }) => service.byAuthor(params.username, viewerId, pageOf(query)),
  "GET /api/groups/:slug/posts": ({ viewerId, params, query }) => service.inGroup(params.slug, viewerId, pageOf(query)),
  "POST /api/posts": async ({ viewerId, json }) => new Reply(201, service.create(viewerId, await json())),
  "GET /api/posts/:id": ({ viewerId, params }) => service.find(idParam(params), viewerId),
  "PATCH /api/posts/:id": async ({ viewerId, params, json }) => service.update(idParam(params), viewerId, await json()),
  "DELETE /api/posts/:id": ({ viewerId, params }) => service.delete(idParam(params), viewerId),
  "PUT /api/posts/:id/saved": ({ viewerId, params }) => service.save(idParam(params), viewerId),
  "DELETE /api/posts/:id/saved": ({ viewerId, params }) => service.unsave(idParam(params), viewerId),
});
