import { LaunchedEffect, rememberPagination, rememberQuery, rememberViewModel } from "compose-typescript";
import type { ListingSort } from "rukun-contract";
import type { ListingRepository } from "../../../../domain/communities/marketplace/listing.ts";
import { LISTING_SORTS, parseListingStatus, type OwnListingsQuery } from "../../../../domain/communities/marketplace/own-listings.ts";
import { rememberQueryChange } from "../../navigation.ts";
import { rememberNotify } from "../../notices.ts";
import { OwnListingsScreen } from "./own-listings-screen.ts";
import { OwnListingsViewModel } from "./own-listings-view-model.ts";

const NEWEST_FIRST = { column: "created" satisfies ListingSort, descending: true };

/** What the viewer sells. A page of its own in all but the address, so its table is only downloaded here. */
export const OwnListingsPage = (listings: ListingRepository, saveFile: (file: Blob, name: string) => void) => {
  const notify = rememberNotify();
  const changeQuery = rememberQueryChange();
  const pagination = rememberPagination({ defaultPageSize: 10, pageSizes: [10, 25, 50], sortColumns: LISTING_SORTS, defaultSort: NEWEST_FIRST });
  const { page, pageSize } = pagination;
  const sort = pagination.sort ?? NEWEST_FIRST;
  const query: OwnListingsQuery = {
    page, pageSize, sort: LISTING_SORTS.find((name) => name === sort.column) ?? "created", descending: sort.descending,
    query: rememberQuery("query")?.trim() ?? "", status: parseListingStatus(rememberQuery("status")),
  };
  const vm = rememberViewModel(() => new OwnListingsViewModel({ listings, notify, changeAddress: changeQuery, saveFile }));
  LaunchedEffect(JSON.stringify(query), () => vm.show(query));
  OwnListingsScreen(vm, pagination, query);
};
