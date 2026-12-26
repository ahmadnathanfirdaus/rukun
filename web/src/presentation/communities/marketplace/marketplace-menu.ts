import { Icon, Modifier } from "compose-typescript";
import { LinkButton, Text } from "compose-typescript/ui";
import { OWN_LISTINGS } from "../../../domain/communities/marketplace/own-listings.ts";
import { stringResource } from "../../../resources/communities/marketplace/strings.ts";
import { Icons } from "../../shared/icons.ts";
import { SideLink, SideList } from "../side-menu.ts";

/** Selling something, and the two pages of the marketplace. */
export const MarketplaceMenu = (selected: "all" | "mine" | null) => {
  LinkButton({ href: "/marketplace/new", leadingIcon: () => Icon(Icons.plus, { size: 18 }), modifier: Modifier.fillMaxWidth().heightIn({ min: 40 }).borderRadius(6) }, () =>
    Text(stringResource("market_sell")));
  SideList(stringResource("market_menu"), () => {
    SideLink({ href: "/marketplace?category=all", label: stringResource("market_all"), icon: Icons.store, selected: selected === "all" });
    SideLink({ href: OWN_LISTINGS, label: stringResource("market_mine"), icon: Icons.bookmark, selected: selected === "mine" });
  });
};
