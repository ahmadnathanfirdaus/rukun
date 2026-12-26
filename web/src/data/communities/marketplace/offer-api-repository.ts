import { HttpError, type HttpClient } from "compose-typescript/network";
import type { Offer } from "rukun-contract";
import { OfferChangedError, type OfferRepository } from "../../../domain/communities/marketplace/offer.ts";
import { toSaveResult } from "../requests.ts";

const unlessChanged = async <T>(request: Promise<T>): Promise<T> => {
  try {
    return await request;
  } catch (e) {
    throw e instanceof HttpError && e.status === 409 ? new OfferChangedError() : e;
  }
};

export const createOfferApiRepository = (http: HttpClient): OfferRepository => ({
  ofListing: (id, signal) => http.get<Offer[]>(`/api/listings/${id}/offers`, { signal }),
  make: (id, offer) => toSaveResult(unlessChanged(http.post<Offer>(`/api/listings/${id}/offers`, offer))),
  answer: (id, status) => unlessChanged(http.put<Offer>(`/api/offers/${id}/status`, { status })),
  review: (id, review) => toSaveResult(http.put<Offer>(`/api/offers/${id}/review`, review)),
});
