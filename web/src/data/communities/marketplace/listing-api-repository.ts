import type { HttpClient } from "compose-typescript/network";
import type { ChangedListings, Listing, ListingSummary, NumberedPage, Page } from "rukun-contract";
import { listingParameters } from "../../../domain/communities/marketplace/listing-filter.ts";
import type { ListingRepository } from "../../../domain/communities/marketplace/listing.ts";
import { nullWhenMissing, toSaveResult } from "../requests.ts";

/** The server takes this many ids at a time. */
const MAX_IDS = 100;
const inBatches = async (ids: readonly number[], send: (ids: string) => Promise<unknown>): Promise<void> => {
  for (let at = 0; at < ids.length; at += MAX_IDS) await send(ids.slice(at, at + MAX_IDS).join());
};

export const createListingApiRepository = (http: HttpClient): ListingRepository => ({
  search: (filter, cursor, signal) =>
    http.get<Page<ListingSummary>>("/api/listings", { query: { ...listingParameters(filter), cursor }, signal }),
  own: ({ descending, ...query }, signal) =>
    http.get<NumberedPage<ListingSummary>>("/api/listings/mine", {
      query: { ...query, query: query.query || null, direction: descending ? "desc" : "asc" }, signal,
    }),
  find: (id, signal) => nullWhenMissing(http.get<Listing>(`/api/listings/${id}`, { signal })),
  setSold: (id, isSold) => http.patch<Listing>(`/api/listings/${id}`, { isSold }),
  remove: async (id) => void (await http.delete(`/api/listings/${id}`)),
  setAllSold: (ids, isSold) => inBatches(ids, (batch) => http.patch<ChangedListings>("/api/listings", { isSold }, { query: { ids: batch } })),
  removeAll: (ids) => inBatches(ids, (batch) => http.delete<ChangedListings>("/api/listings", { query: { ids: batch } })),
  create: (listing) => toSaveResult(http.post<Listing>("/api/listings", listing)),
});
