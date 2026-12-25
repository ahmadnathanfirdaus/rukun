import { Pager, ViewModel } from "compose-typescript";
import type { FriendRequest, PersonCard, Relationship } from "rukun-contract";
import type { PeopleRepository } from "../../domain/people/people.ts";
import { PeopleList } from "./people-list.ts";
import type { RelationshipStore } from "./relationship-store.ts";

export const FRIEND_SECTIONS = ["requests", "suggestions", "all"] as const;
export type FriendSection = (typeof FRIEND_SECTIONS)[number];
export const toFriendSection = (value: string | null): FriendSection => FRIEND_SECTIONS.find((s) => s === value) ?? "requests";

/** Each list starts to load when its section is first opened. */
export class FriendsViewModel extends ViewModel {
  private received: Pager<FriendRequest> | null = null;
  private suggested: Pager<PersonCard> | null = null;
  private everyone: PeopleList | null = null;

  constructor(private readonly people: PeopleRepository, private readonly relationships: RelationshipStore) {
    super();
  }

  /** Answered requests stay in the list until it is loaded again, with a note about the answer. */
  get requests(): Pager<FriendRequest> {
    return this.received ??= new Pager({
      scope: this.viewModelScope, itemKey: ({ person }) => person.id, source: (cursor, signal) => this.people.requests({ cursor, signal }),
    });
  }
  get suggestions(): Pager<PersonCard> {
    return this.suggested ??= new Pager({
      scope: this.viewModelScope, itemKey: (person) => person.id, source: (cursor, signal) => this.people.suggestions({ cursor, signal }),
    });
  }
  get friends(): PeopleList {
    return this.everyone ??= new PeopleList(this.viewModelScope, (query) => (cursor, signal) => this.people.friends({ query, cursor, signal }));
  }

  relationshipWith(person: PersonCard): Relationship {
    return this.relationships.of(person);
  }

  isRefreshing(section: FriendSection): boolean {
    const list = this.listOf(section);
    return list.hasLoaded && list.refreshState.status === "loading";
  }
  /** Starts again from the first page, and keeps the old one until that is there. */
  refresh(section: FriendSection): void {
    this.listOf(section).refresh();
  }

  private listOf(section: FriendSection): Pager<FriendRequest> | Pager<PersonCard> {
    return section === "requests" ? this.requests : section === "suggestions" ? this.suggestions : this.friends.visible.value.pager;
  }
}
