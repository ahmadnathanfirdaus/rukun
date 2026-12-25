import { idParam, type Routes } from "../../shared/http/endpoint.ts";
import type { ReactionService } from "./service.ts";

export const reactionRoutes = (posts: ReactionService, comments: ReactionService): Routes => ({
  "PUT /api/posts/:id/reaction": async ({ viewerId, params, json }) => posts.react(idParam(params), viewerId, await json()),
  "DELETE /api/posts/:id/reaction": ({ viewerId, params }) => posts.remove(idParam(params), viewerId),
  "GET /api/posts/:id/reactions": ({ viewerId, params, query }) => posts.reactors(idParam(params), viewerId, query.get("kind")),
  "PUT /api/comments/:id/reaction": async ({ viewerId, params, json }) => comments.react(idParam(params), viewerId, await json()),
  "DELETE /api/comments/:id/reaction": ({ viewerId, params }) => comments.remove(idParam(params), viewerId),
  "GET /api/comments/:id/reactions": ({ viewerId, params, query }) => comments.reactors(idParam(params), viewerId, query.get("kind")),
});
