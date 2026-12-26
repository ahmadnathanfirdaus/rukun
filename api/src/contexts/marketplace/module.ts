import { createRateLimit } from "../../shared/http/rate-limit.ts";
import type { CreateModule } from "../../shared/module.ts";
import { listingRoutes } from "./handler.ts";
import { offerRoutes } from "./offers/handler.ts";
import { createOfferRepository } from "./offers/repository.ts";
import { createOfferService } from "./offers/service.ts";
import { createListingRepository } from "./repository.ts";
import { createListingService } from "./service.ts";

export const createMarketplaceModule: CreateModule = ({ db, events, now }) => {
  const listings = createListingRepository(db);
  const offers = createOfferRepository(db);
  return {
    ...listingRoutes(createListingService({ db, repository: listings, ratingOf: offers.ratingOf, events, now })),
    ...offerRoutes(createOfferService({ db, listings, offers, events, now }), createRateLimit({ limit: 60, windowMillis: 60 * 60_000, now })),
  };
};
