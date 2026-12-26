import { createOfferApiRepository } from "../data/communities/marketplace/offer-api-repository.ts";
import { http } from "./network.ts";

export const offers = createOfferApiRepository(http);
