import { Alignment, Arrangement, Column, Element, Modifier, Row } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import type { ListingCategory, ListingCondition, UserSummary } from "rukun-contract";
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

export const SellerRow = (seller: UserSummary) => {
  Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(10) }, () => {
    Text(stringResource("listing_seller"), { style: Type.title });
    Row({ verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(12) }, () => {
      AvatarLink(seller, { size: 48, showOnline: true });
      PersonLink(seller);
    });
  });
};
