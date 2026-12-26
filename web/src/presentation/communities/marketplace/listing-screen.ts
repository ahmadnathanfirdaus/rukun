import { Arrangement, Column, Element, Modifier, Row, rememberLocale } from "compose-typescript";
import { AlertDialog, Colors, Divider, Skeleton } from "compose-typescript/ui";
import type { Listing } from "rukun-contract";
import { stringResource as commonString } from "../../../resources/common/strings.ts";
import { stringResource } from "../../../resources/communities/marketplace/strings.ts";
import { openChatWith } from "../../messages/seams.ts";
import { ActionButton } from "../../shared/buttons.ts";
import { Icons } from "../../shared/icons.ts";
import { EmptyState, ErrorNotice } from "../../shared/states.ts";
import { rememberTimeAgo } from "../../shared/time.ts";
import { HEADER_HEIGHT } from "../../theme/theme.ts";
import { rememberNavigate } from "../navigation.ts";
import { ShareActions } from "../share-actions.ts";
import { SoldBadge } from "./listing-card.ts";
import { ListingDetails, SellerRow } from "./listing-details.ts";
import type { ListingViewModel } from "./listing-view-model.ts";
import { PhotoGallery } from "./photo-gallery.ts";
import { priceLabel } from "./price.ts";
import { TitleOf } from "../../shared/page-title.ts";

/** Photos on the left, details on the right; below each other on phones. */
const columns = Modifier.fillMaxWidth().lg((m) => m.css({ display: "grid", "grid-template-columns": "minmax(0, 1fr) 380px", "align-items": "start" }));
const details = Modifier.fillMaxWidth().background(Colors.surface).padding(16).lg((m) => m.css({ "min-height": `calc(100dvh - ${HEADER_HEIGHT}px)` }));

export const ListingScreen = (vm: ListingViewModel) => {
  const state = vm.listing.state.value;
  if (state.status === "loading") return ListingSkeleton();
  if (state.status === "error") return ErrorNotice(() => vm.listing.refresh());
  if (!state.data) return MissingListing();
  ListingContent(vm, state.data);
};

const ListingContent = (vm: ListingViewModel, listing: Listing) => {
  const locale = rememberLocale();
  const { title, category, condition, description } = listing;
  const posted = stringResource("listing_posted", rememberTimeAgo(listing.createdAt, locale), listing.city);
  TitleOf(title);
  Element("div", { modifier: columns }, () => {
    PhotoGallery(title, listing.media);
    Column({ modifier: details, verticalArrangement: Arrangement.spacedBy(16) }, () => {
      if (listing.isSold) Row(() => SoldBadge());
      ListingDetails({ title, heading: "h1", price: priceLabel(listing.price, locale), posted, category, condition, description });
      if (listing.isMine) OwnerActions(vm, listing);
      else ContactSeller(listing);
      ShareActions({ title, path: `/marketplace/${listing.id}` });
    });
  });
};

const ContactSeller = (listing: Listing) => {
  Divider();
  SellerRow(listing.seller);
  ActionButton({
    label: stringResource("listing_message"), icon: Icons.chat, tone: "primary",
    onClick: () => openChatWith(listing.seller.id), modifier: Modifier.fillMaxWidth(),
  });
};

const OwnerActions = (vm: ListingViewModel, listing: Listing) => {
  Row({ modifier: Modifier.fillMaxWidth(), wrap: true, horizontalArrangement: Arrangement.spacedBy(8) }, () => {
    ActionButton({
      label: stringResource(listing.isSold ? "listing_mark_available" : "listing_mark_sold"), icon: listing.isSold ? Icons.store : Icons.check,
      tone: listing.isSold ? "neutral" : "primary", onClick: () => vm.setSold(listing, !listing.isSold), modifier: Modifier.css({ flex: "1 1 auto" }),
    });
    ActionButton({
      label: stringResource("listing_delete"), icon: Icons.trash,
      onClick: () => { vm.confirmingDelete.value = true; }, modifier: Modifier.css({ flex: "1 1 auto" }),
    });
  });
  AlertDialog({
    open: vm.confirmingDelete.value, destructive: true, pending: vm.deleting.value,
    title: stringResource("listing_delete_title", listing.title),
    text: stringResource("listing_delete_body"),
    confirmLabel: stringResource("listing_delete"), dismissLabel: commonString("cancel"),
    onDismissRequest: () => { vm.confirmingDelete.value = false; },
    onConfirm: () => vm.remove(listing),
  });
};

const MissingListing = () => {
  const navigate = rememberNavigate();
  EmptyState({
    as: "h1", title: stringResource("listing_missing"), body: stringResource("listing_missing_body"), icon: "store",
    action: { label: stringResource("listing_back"), onClick: () => navigate("/marketplace") },
  });
};

const ListingSkeleton = () => {
  Element("div", { modifier: columns }, () => {
    Skeleton({ height: "min(70dvh, 100vw)", modifier: Modifier.borderRadius(0).heightIn({ max: 640 }) });
    Column({ modifier: details, verticalArrangement: Arrangement.spacedBy(12) }, () => {
      Skeleton({ width: "80%", height: 26 });
      Skeleton({ width: "40%", height: 22 });
      Skeleton({ height: 120 });
    });
  });
};
