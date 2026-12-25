import type { ListingCategory, ListingCondition } from "rukun-contract";
import { LISTING_CATEGORIES, LISTING_CONDITIONS, parsePrice } from "./listing.ts";

/** What the marketplace shows. It lives in the address, so a search can be shared and survives the back button. */
export interface ListingFilter {
  query: string;
  category: ListingCategory | null;
  /** Any of these; empty for all. Always in the order of LISTING_CONDITIONS, so the same choice is the same address. */
  conditions: readonly ListingCondition[];
  minPrice: number | null;
  maxPrice: number | null;
}
export const NO_FILTER: ListingFilter = { query: "", category: null, conditions: [], minPrice: null, maxPrice: null };

/** Reads the filter from address parameters. Anything unknown is ignored. */
export const parseListingFilter = (parameter: (name: string) => string | null): ListingFilter => ({
  query: parameter("query")?.trim() ?? "",
  category: LISTING_CATEGORIES.find((c) => c === parameter("category")) ?? null,
  conditions: LISTING_CONDITIONS.filter((c) => parameter("condition")?.split(",").includes(c)),
  minPrice: parsePrice(parameter("minPrice") ?? ""),
  maxPrice: parsePrice(parameter("maxPrice") ?? ""),
});

/** Parameters shared by the address of the page and the API. Empty ones are left out. */
export const listingParameters = (filter: ListingFilter): Record<string, string> => ({
  ...(filter.category && { category: filter.category }),
  ...(filter.conditions.length > 0 && { condition: filter.conditions.join() }),
  ...(filter.query && { query: filter.query }),
  ...(filter.minPrice != null && { minPrice: String(filter.minPrice) }),
  ...(filter.maxPrice != null && { maxPrice: String(filter.maxPrice) }),
});
/** Adds a condition, or takes it out. */
export const withCondition = (filter: ListingFilter, condition: ListingCondition): ListingFilter => ({
  ...filter, conditions: LISTING_CONDITIONS.filter((c) => filter.conditions.includes(c) !== (c === condition)),
});
export const listingAddress = (filter: ListingFilter): string => {
  const search = new URLSearchParams(listingParameters(filter)).toString();
  return search ? `/marketplace?${search}` : "/marketplace";
};
