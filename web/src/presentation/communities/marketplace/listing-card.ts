import { Arrangement, Box, Alignment, Column, Image, Link, rememberLocale } from "compose-typescript";
import { Colors, Skeleton, Text } from "compose-typescript/ui";
import type { ListingSummary } from "rukun-contract";
import { stringResource } from "../../../resources/communities/marketplace/strings.ts";
import { Modifier } from "../../theme/modifier.ts";
import { Type } from "../../theme/theme.ts";
import { priceLabel } from "./price.ts";

const square = Modifier.fillMaxWidth().css({ height: "auto", "aspect-ratio": "1" }).borderRadius(8);

/** Square photo, price, title, and city. The whole card opens the listing. */
export const ListingCard = (listing: ListingSummary) => {
  const locale = rememberLocale();
  Link({
    href: `/marketplace/${listing.id}`,
    modifier: Modifier.plainLink().css({ display: "block" }).borderRadius(8).hover((m) => m.css({ filter: "brightness(0.96)" })),
  }, () => {
    Column({ verticalArrangement: Arrangement.spacedBy(2) }, () => {
      Box({ modifier: Modifier.fillMaxWidth().margin({ bottom: 6 }), contentAlignment: Alignment.TopStart }, () => {
        Image({ src: listing.coverUrl, contentDescription: "", width: 400, height: 400, contentScale: "cover", modifier: square.background(Colors.surfaceVariant).alpha(listing.isSold ? 0.6 : 1) });
        if (listing.isSold) SoldBadge();
      });
      Text(priceLabel(listing.price, locale), { style: Type.title });
      Text(listing.title, { style: Type.body, maxLines: 2 });
      Text(listing.city, { style: Type.small, color: Colors.muted, maxLines: 1 });
    });
  });
};

export const SoldBadge = () => {
  Text(stringResource("listing_sold"), {
    style: Type.small, fontWeight: 700,
    modifier: Modifier.margin(8).padding({ horizontal: 10, vertical: 4 }).borderRadius(6).background(Colors.secondary).color(Colors.onSecondary),
  });
};

export const ListingCardSkeleton = () => {
  Column({ verticalArrangement: Arrangement.spacedBy(8) }, () => {
    Skeleton({ modifier: square });
    Skeleton({ width: "50%" });
    Skeleton({ width: "80%", height: 12 });
  });
};
