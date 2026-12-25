import type { CreateModule } from "../../shared/module.ts";
import { listingRoutes } from "./handler.ts";
import { createListingRepository } from "./repository.ts";
import { createListingService } from "./service.ts";

export const createMarketplaceModule: CreateModule = ({ db, events, now }) =>
  listingRoutes(createListingService({ db, repository: createListingRepository(db), events, now }));
