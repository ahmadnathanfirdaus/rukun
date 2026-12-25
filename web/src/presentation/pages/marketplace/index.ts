import { LaunchedEffect, LocalRouter, lazyComposable, rememberQuery, retain, type PageMetaBuilder } from "compose-typescript";
import { listings } from "../../../di/communities.ts";
import { saveFile } from "../../../di/downloads.ts";
import { listingAddress, parseListingFilter } from "../../../domain/communities/marketplace/listing-filter.ts";
import { getString } from "../../../resources/communities/marketplace/strings.ts";
import { MarketplaceScreen } from "../../communities/marketplace/marketplace-screen.ts";
import { MarketplaceViewModel } from "../../communities/marketplace/marketplace-view-model.ts";
import { rememberNavigate } from "../../communities/navigation.ts";
import { ErrorNotice, RowSkeletons } from "../../shared/states.ts";

export const meta: PageMetaBuilder = ({ locale }) => ({ title: `${getString(locale, "market_title")} | Rukun` });

const OwnListingsPage = lazyComposable(() => import("../../communities/marketplace/own/own-listings-page.ts").then((m) => m.OwnListingsPage), {
  placeholder: () => RowSkeletons(), error: (_, retry) => ErrorNotice(retry),
});

const MarketplacePage = () => {
  if (rememberQuery("mine") === "1") OwnListingsPage(listings, saveFile);
  else EverythingForSale();
};
export default MarketplacePage;

const EverythingForSale = () => {
  const navigate = rememberNavigate();
  const router = LocalRouter.current;
  const filter = parseListingFilter((name) => router.query(name));
  // Typing replaces the address, so the back button leaves the page instead of undoing letters.
  // Kept for the way back from a listing, so the same cards are there, at the same place.
  const vm = retain(() => new MarketplaceViewModel(listings, filter, (address) => navigate(address, { replace: true })), { onRelease: (left) => left.clear() });
  LaunchedEffect(listingAddress(filter), () => vm.show(filter));
  MarketplaceScreen(vm);
};
