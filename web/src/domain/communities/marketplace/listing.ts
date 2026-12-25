import type { Listing, ListingCategory, ListingCondition, ListingSummary, NewListing, NumberedPage, Page } from "rukun-contract";
import { MIN_NAME, checkText, type FieldErrors, type SaveResult } from "../save-result.ts";
import type { ListingFilter } from "./listing-filter.ts";
import type { OwnListingsQuery } from "./own-listings.ts";

export const LISTING_CATEGORIES: readonly ListingCategory[] = ["vehicles", "electronics", "home", "fashion", "hobbies", "family", "property", "other"];
export const LISTING_CONDITIONS: readonly ListingCondition[] = ["new", "like_new", "good", "fair"];
export const LISTING_LIMITS = { title: 120, city: 80, description: 5000, photos: 8, price: 100_000_000_000 };

export interface ListingRepository {
  search(filter: ListingFilter, cursor: string | null, signal?: AbortSignal): Promise<Page<ListingSummary>>;
  /** What the viewer sells, sold items included. A page past the end is empty. */
  own(query: OwnListingsQuery, signal?: AbortSignal): Promise<NumberedPage<ListingSummary>>;
  /** null when the listing does not exist. */
  find(id: number, signal?: AbortSignal): Promise<Listing | null>;
  setSold(id: number, isSold: boolean): Promise<Listing>;
  remove(id: number): Promise<void>;
  /** Several of the viewer's own at once. Those that are gone already do not matter. */
  setAllSold(ids: readonly number[], isSold: boolean): Promise<void>;
  removeAll(ids: readonly number[]): Promise<void>;
  create(listing: NewListing): Promise<SaveResult<Listing>>;
}

/** Reads "1500000", "1.500.000", or "Rp 1,500,000". null when it is not a whole amount of rupiah. */
export const parsePrice = (text: string): number | null => {
  const amount = text.replace(/^\s*rp\.?/i, "").replace(/\s/g, "");
  if (!/^(\d+|\d{1,3}([.,]\d{3})+)$/.test(amount)) return null;
  const price = Number(amount.replace(/[.,]/g, ""));
  return price <= LISTING_LIMITS.price ? price : null;
};

export interface ListingDraft {
  title: string;
  /** As typed; see parsePrice(). */
  price: string;
  city: string;
  category: ListingCategory | "";
  condition: ListingCondition | "";
  description: string;
}

export const validateListingDraft = (draft: ListingDraft, photoCount: number): FieldErrors => {
  const errors = checkText(
    { title: draft.title, price: draft.price, category: draft.category, condition: draft.condition, city: draft.city },
    { ...LISTING_LIMITS, price: 40, category: 40, condition: 40 },
    { title: MIN_NAME },
  );
  if (!errors.price && parsePrice(draft.price) === null) errors.price = "invalid";
  if (draft.description.trim().length > LISTING_LIMITS.description) errors.description = "too_long";
  if (!photoCount) errors.mediaIds = "required";
  else if (photoCount > LISTING_LIMITS.photos) errors.mediaIds = "too_long";
  return errors;
};

/** Only for drafts that passed validateListingDraft(). */
export const toNewListing = (draft: ListingDraft, mediaIds: number[]): NewListing => ({
  title: draft.title.trim(),
  price: parsePrice(draft.price)!,
  city: draft.city.trim(),
  category: draft.category as ListingCategory,
  condition: draft.condition as ListingCondition,
  description: draft.description.trim(),
  mediaIds,
});
