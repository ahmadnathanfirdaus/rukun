import type { UserSummary } from "./people.ts";
import type { MediaItem } from "./posts.ts";

/** The color a group gives its page. The website decides on the exact shades. */
export type GroupAccent = "blue" | "teal" | "green" | "orange" | "red" | "purple";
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
  /** null for the color of Rukun itself. */
  accent: GroupAccent | null;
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

/** For admins only. Fields that are left out stay as they are. */
export interface GroupUpdate {
  name?: string;
  description?: string;
  accent?: GroupAccent | null;
}

export type ManagedMemberSort = "name" | "joined" | "posts" | "reports";
/** A member as the people who look after the group see them. */
export interface ManagedMember extends GroupMember {
  postCount: number;
  /** null when they never posted here. */
  lastPostAt: string | null;
  /** Reports about their posts in this group, answered ones included. */
  reportCount: number;
}
/** Whom a change was made to. The viewer, and people who are not members, are left out. */
export interface ChangedMembers {
  ids: number[];
}

export type ReportReason = "spam" | "unkind" | "false_info" | "off_topic" | "other";
export interface NewReport {
  reason: ReportReason;
  note?: string;
}
/** "kept" and "removed" are what the admins decided. */
export type ReportStatus = "open" | "kept" | "removed";
/** Somebody asked the admins of a group to look at a post. Only admins see who it was. */
export interface PostReport {
  id: number;
  /** null once the post is gone. */
  postId: number | null;
  /** The start of the text, as it was when it was reported. */
  excerpt: string;
  author: UserSummary;
  reporter: UserSummary;
  reason: ReportReason;
  note: string;
  status: ReportStatus;
  createdAt: string;
  handledBy: UserSummary | null;
  handledAt: string | null;
}

export type GroupLogKind =
  | "created" | "details_changed" | "request_approved" | "request_declined"
  | "member_removed" | "admin_added" | "admin_removed" | "post_removed" | "post_kept";
/** Something the admins did, so that several of them know what the others decided. */
export interface GroupLogEntry {
  id: number;
  kind: GroupLogKind;
  actor: UserSummary;
  /** Whom it was about. */
  subject: UserSummary | null;
  createdAt: string;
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
  /** People the viewer brings along. Counted in goingCount. */
  myGuests: number;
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
  sellerRating: SellerRating;
  isMine: boolean;
}
/** What buyers said about somebody after a sale. */
export interface SellerRating {
  /** 1 to 5, or null without any reviews. */
  average: number | null;
  count: number;
}
/**
 * The seller answers a waiting offer, and marks an accepted one as done once the item changed hands.
 * The buyer can take back an offer that is not done yet.
 */
export type OfferStatus = "waiting" | "accepted" | "declined" | "withdrawn" | "done";
export interface Review {
  /** 1 to 5. */
  stars: number;
  text: string;
}
/** Seen by the buyer and the seller, and nobody else. */
export interface Offer {
  id: number;
  buyer: UserSummary;
  price: number;
  note: string;
  status: OfferStatus;
  createdAt: string;
  /** When it was accepted, declined, or withdrawn. */
  answeredAt: string | null;
  doneAt: string | null;
  /** Written by the buyer once it is done. */
  review: Review | null;
}
export interface NewOffer {
  price: number;
  note?: string;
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
