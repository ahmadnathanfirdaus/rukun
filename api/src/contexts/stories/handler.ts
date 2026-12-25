import { idParam, Reply, type Routes } from "../../shared/http/endpoint.ts";
import type { StoryService } from "./service.ts";

export const storyRoutes = (service: StoryService): Routes => ({
  "GET /api/stories": ({ viewerId }) => service.trays(viewerId),
  "POST /api/stories": async ({ viewerId, json }) => new Reply(201, service.create(viewerId, await json())),
  "PUT /api/stories/:id/seen": ({ viewerId, params }) => service.markSeen(idParam(params), viewerId),
  "DELETE /api/stories/:id": ({ viewerId, params }) => service.delete(idParam(params), viewerId),
});
