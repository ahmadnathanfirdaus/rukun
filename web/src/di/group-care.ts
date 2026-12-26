import { createGroupCareApiRepository } from "../data/communities/groups/group-care-api-repository.ts";
import { http } from "./network.ts";

export const groupCare = createGroupCareApiRepository(http);
export { savedViewStorage } from "../data/communities/groups/saved-view-storage.ts";
