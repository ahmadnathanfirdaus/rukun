import { idParam, Reply, type Routes } from "../../../shared/http/endpoint.ts";
import type { OfferService } from "./service.ts";

export const offerRoutes = (service: OfferService, limitOffers: (key: string) => void): Routes => ({
  "GET /api/listings/:id/offers": ({ viewerId, params }) => service.ofListing(viewerId, idParam(params)),
  "POST /api/listings/:id/offers": async ({ viewerId, params, json }) => {
    limitOffers(String(viewerId));
    return new Reply(201, service.make(viewerId, idParam(params), await json()));
  },
  "PUT /api/offers/:id/status": async ({ viewerId, params, json }) => service.answer(viewerId, idParam(params), await json()),
  "PUT /api/offers/:id/review": async ({ viewerId, params, json }) => service.review(viewerId, idParam(params), await json()),
});
