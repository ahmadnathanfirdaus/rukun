import { parseCursor, parseLimit } from "../../shared/http/cursor.ts";
import { idParam, type Routes } from "../../shared/http/endpoint.ts";
import type { Counts } from "./counts.ts";
import type { NotificationService } from "./service.ts";

export const notificationRoutes = (service: NotificationService, counts: Counts): Routes => ({
  "GET /api/notifications": ({ viewerId, query }) =>
    service.list(viewerId, parseCursor(query.get("cursor")), parseLimit(query.get("limit"), 20)),
  "PUT /api/notifications/read": ({ viewerId }) => service.markAllRead(viewerId),
  "PUT /api/notifications/:id/read": ({ viewerId, params }) => service.markRead(viewerId, idParam(params)),
  "PUT /api/notifications/:id/dismissed": ({ viewerId, params }) => service.setDismissed(viewerId, idParam(params), true),
  "DELETE /api/notifications/:id/dismissed": ({ viewerId, params }) => service.setDismissed(viewerId, idParam(params), false),
  "GET /api/counts": ({ viewerId }) => counts.of(viewerId),
});
