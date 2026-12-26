import { Alignment, Arrangement, Column, Element, Modifier, Row, rememberLocale } from "compose-typescript";
import { Colors, Rating, RichTooltip, Text } from "compose-typescript/ui";
import type { ListingCategory, ListingCondition, UserSummary, SellerRating } from "rukun-contract";
import { stringResource } from "../../../resources/communities/marketplace/strings.ts";
import { AvatarLink, PersonLink } from "../../shared/avatar.ts";
import { Type } from "../../theme/theme.ts";

export interface ListingDetailsProps {
  title: string;
  /** "h1" on the page of the listing itself, "h3" in the preview. */
  heading: "h1" | "h3";
  price: string;
  posted: string | null;
  category: ListingCategory | null;
  condition: ListingCondition | null;
  description: string;
}
/** Texts of a listing, shared by its page and the preview while writing one. */
export const ListingDetails = (p: ListingDetailsProps) => {
  Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(4) }, () => {
    Text(p.title, { as: p.heading, style: Type.page });
    Text(p.price, { style: Type.section });
    if (p.posted) Text(p.posted, { style: Type.small, color: Colors.muted });
  });
  if (p.condition || p.category) {
    Element("dl", { modifier: Modifier.fillMaxWidth().css({ display: "grid", "grid-template-columns": "auto 1fr", gap: "6px 24px" }) }, () => {
      if (p.condition) Detail(stringResource("listing_condition"), stringResource(`listing_condition_${p.condition}`));
      if (p.category) Detail(stringResource("listing_category"), stringResource(`listing_category_${p.category}`));
    });
  }
  if (p.description) Text(p.description, { as: "p", style: Type.body, modifier: Modifier.css({ "white-space": "pre-line" }) });
};

const Detail = (label: string, value: string) => {
  Text(label, { as: "dt", style: Type.strong });
  Text(value, { as: "dd", style: Type.body });
};

export const SellerRow = (seller: UserSummary, rating?: SellerRating) => {
  Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(10) }, () => {
    Text(stringResource("listing_seller"), { style: Type.title });
    Row({ verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(12) }, () => {
      AvatarLink(seller, { size: 48, showOnline: true });
      Column({ verticalArrangement: Arrangement.spacedBy(2) }, () => {
        PersonLink(seller);
        if (rating) RatingOfSeller(rating);
      });
    });
  });
};

const RatingOfSeller = ({ average, count }: SellerRating) => {
  const locale = rememberLocale();
  if (average === null) return Text(stringResource("seller_no_reviews"), { style: Type.small, color: Colors.muted });
  const exact = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(average);
  RichTooltip({ title: stringResource("seller_rating"), text: stringResource("seller_rating_body") }, () => {
    Row({ verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(6), modifier: Modifier.attr("tabindex", 0).borderRadius(4) }, () => {
      Rating({ label: stringResource("seller_rating"), hideLabel: true, value: average, size: 16, valueText: (_, max) => stringResource("seller_stars", exact, max) });
      Text(stringResource("seller_reviews", exact, count), { style: Type.small, color: Colors.muted });
    });
  });
};
