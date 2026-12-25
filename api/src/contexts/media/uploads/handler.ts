import { patient, Reply, type Routes } from "../../../shared/http/endpoint.ts";
import type { UploadService } from "./service.ts";

export const uploadRoutes = (service: UploadService): Routes => ({
  "POST /api/uploads": async ({ viewerId, json }) => new Reply(201, await service.start(viewerId, await json())),
  "GET /api/uploads/:id": ({ viewerId, params }) => service.find(viewerId, params.id),
  "PUT /api/uploads/:id": patient(({ viewerId, params, query, request }) => service.append(viewerId, params.id, query.get("offset"), request)),
  "POST /api/uploads/:id/complete": patient(async ({ viewerId, params, json }) => new Reply(201, await service.complete(viewerId, params.id, await json()))),
  "DELETE /api/uploads/:id": ({ viewerId, params }) => service.cancel(viewerId, params.id),
});
