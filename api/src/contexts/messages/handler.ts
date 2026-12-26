import { parseCursor, parseLimit } from "../../shared/http/cursor.ts";
import { idParam, Reply, type Routes } from "../../shared/http/endpoint.ts";
import type { MessageService } from "./service.ts";

export const messageRoutes = (service: MessageService, limitSending: (key: string) => void): Routes => ({
  "GET /api/conversations": ({ viewerId, query }) =>
    service.list(viewerId, parseCursor(query.get("cursor")), parseLimit(query.get("limit"), 20)),
  "POST /api/conversations": async ({ viewerId, json }) => {
    const body = await json();
    if (body.userIds === undefined) return service.openWith(viewerId, body);
    limitSending(String(viewerId));
    return new Reply(201, service.openGroup(viewerId, body));
  },
  "GET /api/conversations/:id": ({ viewerId, params }) => service.find(viewerId, idParam(params)),
  "GET /api/conversations/:id/messages": ({ viewerId, params, query }) =>
    service.messages(viewerId, idParam(params), parseCursor(query.get("cursor")), parseLimit(query.get("limit"), 30)),
  "POST /api/conversations/:id/messages": async ({ viewerId, params, json }) => {
    limitSending(String(viewerId));
    return new Reply(201, service.send(viewerId, idParam(params), await json()));
  },
  "PUT /api/conversations/:id/hidden": ({ viewerId, params }) => service.setHidden(viewerId, idParam(params), true),
  "DELETE /api/conversations/:id/hidden": ({ viewerId, params }) => service.setHidden(viewerId, idParam(params), false),
  "PUT /api/conversations/:id/read": ({ viewerId, params }) => service.markRead(viewerId, idParam(params)),
});
