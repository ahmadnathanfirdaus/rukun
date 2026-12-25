import { parseCursor, parseLimit } from "../../shared/http/cursor.ts";
import { idParam, Reply, type Routes } from "../../shared/http/endpoint.ts";
import type { EventFilter, EventService } from "./service.ts";

const FILTERS: EventFilter[] = ["upcoming", "mine", "past"];

export const eventRoutes = (service: EventService): Routes => ({
  "GET /api/events": ({ viewerId, query }) =>
    service.list(
      viewerId, FILTERS.find((f) => f === query.get("filter")) ?? "upcoming",
      parseCursor(query.get("cursor")), parseLimit(query.get("limit"), 12),
    ),
  "POST /api/events": async ({ viewerId, json }) => new Reply(201, service.create(viewerId, await json())),
  "GET /api/events/calendar": ({ viewerId, query }) => service.calendar(viewerId, query.get("from"), query.get("to")),
  "GET /api/events/:id": ({ viewerId, params }) => service.find(viewerId, idParam(params)),
  "PUT /api/events/:id/response": async ({ viewerId, params, json }) => service.respond(viewerId, idParam(params), await json()),
  "PUT /api/events/:id/cancellation": ({ viewerId, params }) => service.cancel(viewerId, idParam(params)),
});
