import { createAccountApiRepository } from "../data/people/account-api-repository.ts";
import { createPasskeyApiRepository } from "../data/people/passkey-api-repository.ts";
import { createPeopleApiRepository } from "../data/people/people-api-repository.ts";
import { RelationshipStore, learningPeople } from "../presentation/people/relationship-store.ts";
import { http } from "./network.ts";
import { unreadCounts } from "./notifications.ts";

const api = createPeopleApiRepository(http);

/** Lives as long as the tab, so a person looks the same on every screen. Answers to requests count on the badges at once. */
export const relationships = new RelationshipStore(api, {
  change: (by) => unreadCounts.change({ friendRequests: Math.max(0, unreadCounts.current.value.friendRequests + by) }),
  confirm: () => unreadCounts.confirm(),
});
export const people = learningPeople(api, relationships);
export const account = createAccountApiRepository(http);
export const passkeys = createPasskeyApiRepository(http);
