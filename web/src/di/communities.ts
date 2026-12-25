import { createEventApiRepository } from "../data/communities/events/event-api-repository.ts";
import { createGroupApiRepository } from "../data/communities/groups/group-api-repository.ts";
import { createListingApiRepository } from "../data/communities/marketplace/listing-api-repository.ts";
import { http } from "./network.ts";

export const groups = createGroupApiRepository(http);
export const events = createEventApiRepository(http);
export const listings = createListingApiRepository(http);
