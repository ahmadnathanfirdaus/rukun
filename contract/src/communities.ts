import type { UserSummary } from "./people.ts";
import type { MediaItem } from "./posts.ts";

export type GroupMembership = "none" | "requested" | "member" | "admin";
export interface GroupSummary {
  id: number;
  slug: string;
  name: string;
  coverUrl: string;
  isPrivate: boolean;
  category: string;
  memberCount: number;
  membership: GroupMembership;
}
export interface Group extends GroupSummary {
  description: string;
  createdAt: string;
  postsPerDay: number;
  friendsInGroup: UserSummary[];
  /** false when the viewer has to join before reading. */
  canRead: boolean;
}
export interface GroupMember {
  person: UserSummary;
  isAdmin: boolean;
  joinedAt: string;
}
export interface NewGroup {
  name: string;
  description: string;
  isPrivate: boolean;
  category: string;
}

export type EventResponse = "going" | "interested" | null;
export interface EventSummary {
  id: number;
  title: string;
  coverUrl: string;
  startsAt: string;
  place: string;
  goingCount: number;
  interestedCount: number;
  myResponse: EventResponse;
  /** Called off by the host. Nobody can answer anymore. */
  isCancelled: boolean;
}
export interface EventDetail extends EventSummary {
  description: string;
  /** null when the host left it open. */
  endsAt: string | null;
  /** When it counts as over: at its end, or some hours after the start when that is open. */
  overAt: string;
  host: UserSummary;
  friendsGoing: UserSummary[];
}
export interface NewEvent {
  title: string;
  description: string;
  startsAt: string;
  endsAt: string | null;
  place: string;
}

export type ListingCategory = "vehicles" | "electronics" | "home" | "fashion" | "hobbies" | "family" | "property" | "other";
export type ListingCondition = "new" | "like_new" | "good" | "fair";
export interface ListingSummary {
  id: number;
  title: string;
  /** Rupiah, 0 means free. */
  price: number;
  city: string;
  category: ListingCategory;
  coverUrl: string;
  isSold: boolean;
  createdAt: string;
}
export interface Listing extends ListingSummary {
  description: string;
  condition: ListingCondition;
  media: MediaItem[];
  seller: UserSummary;
  isMine: boolean;
}
export interface NewListing {
  title: string;
  price: number;
  city: string;
  category: ListingCategory;
  condition: ListingCondition;
  description: string;
  mediaIds: number[];
}

/** Which of one's own listings a change was made to. Listings that are gone already are left out. */
export interface ChangedListings {
  ids: number[];
}

export type ListingSort = "created" | "price" | "title";
/** One numbered page, for tables. */
export interface NumberedPage<T> {
  items: T[];
  /** Starts at 1. */
  page: number;
  pageSize: number;
  totalItems: number;
}
