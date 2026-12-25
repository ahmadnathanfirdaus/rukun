import type { Routes } from "../../shared/http/endpoint.ts";
import { hashToken, readSessionCookie } from "../accounts/sessions.ts";
import type { PushService } from "./service.ts";

export const pushRoutes = (service: PushService): Routes => ({
  "GET /api/push/key": () => ({ publicKey: service.publicKey() }),
  "PUT /api/push/subscription": async ({ viewerId, request, json }) =>
    service.subscribe(viewerId, hashToken(readSessionCookie(request)!), await json()),
  "DELETE /api/push/subscription": async ({ viewerId, json }) => service.unsubscribe(viewerId, await json()),
});
