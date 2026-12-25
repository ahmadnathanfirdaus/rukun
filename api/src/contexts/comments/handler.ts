import { parseCursor, parseLimit } from "../../shared/http/cursor.ts";
import { idParam, Reply, type Routes } from "../../shared/http/endpoint.ts";
import type { CommentService } from "./service.ts";

export const commentRoutes = (service: CommentService): Routes => ({
  "GET /api/posts/:id/comments": ({ viewerId, params, query }) => {
    const parent = query.get("parentId");
    return service.list(idParam(params), viewerId, parent ? idParam({ parent }, "parent") : null, {
      cursor: parseCursor(query.get("cursor")),
      limit: parseLimit(query.get("limit")),
    });
  },
  "POST /api/posts/:id/comments": async ({ viewerId, params, json }) =>
    new Reply(201, service.create(idParam(params), viewerId, await json())),
  "DELETE /api/comments/:id": ({ viewerId, params }) => service.delete(idParam(params), viewerId),
});
