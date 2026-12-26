import { Alignment, Arrangement, Image, Link, Modifier, Row } from "compose-typescript";
import { Badge, Colors, Text, type DataTableLabels, type PaginationLabels } from "compose-typescript/ui";
import type { ListingSort, ListingSummary } from "rukun-contract";
import { stringResource as marketString } from "../../../../resources/communities/marketplace/strings.ts";
import { getString, stringResource } from "../../../../resources/communities/own-listings/strings.ts";
import { Type } from "../../../theme/theme.ts";

const PHOTO_SIZE = 48;
const photo = Modifier.size(PHOTO_SIZE).borderRadius(6).background(Colors.surfaceVariant).css({ "flex-shrink": "0" });

/** Photo and title; both open the listing. */
export const ListingName = (listing: ListingSummary) => {
  Link({ href: `/marketplace/${listing.id}`, modifier: Modifier.color("inherit").css({ "text-decoration": "none" }).hover((m) => m.css({ "text-decoration": "underline" })) }, () => {
    Row({ verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(12) }, () => {
      Image({ src: listing.coverUrl, contentDescription: "", width: PHOTO_SIZE, height: PHOTO_SIZE, contentScale: "cover", modifier: photo.alpha(listing.isSold ? 0.6 : 1) });
      Text(listing.title, { style: Type.strong, maxLines: 2 });
    });
  });
};

export const ListingStatusLabel = (isSold: boolean) => {
  Row({ verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(6) }, () => {
    Badge({ color: isSold ? Colors.muted : Colors.success });
    Text(isSold ? marketString("listing_sold") : stringResource("own_status_available"), { style: Type.body, modifier: Modifier.css({ "white-space": "nowrap" }) });
  });
};

/** "cheapest first" */
export const sortText = (locale: string, sort: ListingSort, descending: boolean): string =>
  getString(locale, `own_sort_${sort}_${descending ? "down" : "up"}`);

export const pageLabels = (locale: string): PaginationLabels => ({
  navigation: getString(locale, "own_pages"),
  first: getString(locale, "pages_first"), previous: getString(locale, "pages_previous"),
  next: getString(locale, "pages_next"), last: getString(locale, "pages_last"),
  page: (page) => getString(locale, "pages_page", page),
  position: (page, count) => getString(locale, "pages_position", page, count),
  pageSize: getString(locale, "pages_size"),
  range: (from, to, total) => getString(locale, "pages_range", from, to, total),
});

/** `sortOf` finds the column by its header, which is all the table gives. */
export const tableLabels = (locale: string, sortOf: (header: string) => ListingSort): Partial<DataTableLabels> => ({
  sortBy: getString(locale, "own_sort"),
  ascending: (header) => sortText(locale, sortOf(header), false), descending: (header) => sortText(locale, sortOf(header), true),
  selectRow: (title) => getString(locale, "table_select_row", title), selectPage: getString(locale, "table_select_page"),
  selectAll: (count) => getString(locale, "table_select_all", count), selected: (count) => getString(locale, "table_selected", count),
  clearSelection: getString(locale, "table_clear"), copy: getString(locale, "table_copy"), copied: getString(locale, "table_copied"),
  view: getString(locale, "table_view"), columns: getString(locale, "table_columns"), density: getString(locale, "table_density"),
  comfortable: getString(locale, "table_comfortable"), compact: getString(locale, "table_compact"), export: getString(locale, "table_export"),
});
