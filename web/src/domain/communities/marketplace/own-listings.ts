import type { ListingSort } from "rukun-contract";

export const LISTING_STATUSES = ["all", "available", "sold"] as const;
export type ListingStatus = (typeof LISTING_STATUSES)[number];
export const LISTING_SORTS: readonly ListingSort[] = ["created", "price", "title"];

/** One page of what the viewer sells. */
export interface OwnListingsQuery {
  /** Starts at 1. */
  page: number;
  pageSize: number;
  sort: ListingSort;
  descending: boolean;
  query: string;
  status: ListingStatus;
}

export const OWN_LISTINGS = "/marketplace?mine=1";

export const parseListingStatus = (value: string | null): ListingStatus => LISTING_STATUSES.find((s) => s === value) ?? "all";

/** What people expect first: the newest, the cheapest, and the start of the alphabet. */
export const startsDescending = (sort: ListingSort): boolean => sort === "created";
