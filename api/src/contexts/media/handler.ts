import { patient, Reply, type Endpoint, type Routes } from "../../shared/http/endpoint.ts";
import { ValidationFailed } from "../../shared/http/errors.ts";
import { serveFile } from "./serve-file.ts";
import type { MediaService } from "./service.ts";

export const mediaRoutes = (service: MediaService): Routes => {
  const serve: Endpoint = patient(async ({ request, params, viewerId }) => {
    const { file, originalName } = await service.open(viewerId, params.file);
    return serveFile(request, file, originalName);
  });
  return {
    "POST /api/media": patient(async ({ viewerId, request }) => {
      const form = await request.formData().catch(() => {
        throw new ValidationFailed({ file: "invalid" });
      });
      return new Reply(201, await service.upload(viewerId, { file: form.get("file"), alt: form.get("alt") }));
    }),
    "GET /media/uploads/:file": serve,
    "HEAD /media/uploads/:file": serve,
  };
};
