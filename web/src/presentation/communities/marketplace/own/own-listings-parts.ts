import { Alignment, Arrangement, Image, Link, Row } from "compose-typescript";
import { Badge, Colors, Text, type DataTableLabels } from "compose-typescript/ui";
import type { ListingSort, ListingSummary } from "rukun-contract";
import { stringResource as marketString } from "../../../../resources/communities/marketplace/strings.ts";
import { getString, stringResource } from "../../../../resources/communities/own-listings/strings.ts";
import { tableLabels } from "../../../shared/table-labels.ts";
import { Modifier } from "../../../theme/modifier.ts";
import { Type } from "../../../theme/theme.ts";

const PHOTO_SIZE = 48;
const photo = Modifier.size(PHOTO_SIZE).borderRadius(6).background(Colors.surfaceVariant).css({ "flex-shrink": "0" });

/** Photo and title; both open the listing. */
export const ListingName = (listing: ListingSummary) => {
  Link({ href: `/marketplace/${listing.id}`, modifier: Modifier.titleLink() }, () => {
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

/** `sortOf` finds the column by its header, which is all the table gives. */
export const listingTableLabels = (locale: string, sortOf: (header: string) => ListingSort): Partial<DataTableLabels> => tableLabels(locale, {
  ascending: (header) => sortText(locale, sortOf(header), false), descending: (header) => sortText(locale, sortOf(header), true),
});
