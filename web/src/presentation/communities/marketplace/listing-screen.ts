import { Arrangement, Column, Element, Icon, Modifier, Row, key, lazyComposable, mutableStateOf, remember, rememberLocale } from "compose-typescript";
import { AlertDialog, Breadcrumbs, Colors, DropdownMenuItem, HorizontalDivider, Skeleton, SkeletonText, SplitButton, Text } from "compose-typescript/ui";
import type { Listing } from "rukun-contract";
import { NO_FILTER, listingAddress } from "../../../domain/communities/marketplace/listing-filter.ts";
import type { OfferRepository } from "../../../domain/communities/marketplace/offer.ts";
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

/** Few people who look at an item make an offer, so all of it comes later. */
const OfferPanel = lazyComposable(() => import("./offers/offer-panel.ts").then((m) => m.OfferPanel), {
  placeholder: () => SkeletonText({ lines: 2 }), error: (_, retry) => ErrorNotice(retry),
});

export const ListingScreen = (vm: ListingViewModel, offers: OfferRepository) => {
  const state = vm.listing.state.value;
  if (state.status === "loading") return ListingSkeleton();
  if (state.status === "error") return ErrorNotice(() => vm.listing.refresh());
  if (!state.data) return MissingListing();
  ListingContent(vm, state.data, offers);
};

const ListingContent = (vm: ListingViewModel, listing: Listing, offers: OfferRepository) => {
  const locale = rememberLocale();
  const { title, category, condition, description } = listing;
  const posted = stringResource("listing_posted", rememberTimeAgo(listing.createdAt, locale), listing.city);
  TitleOf(title);
  Element("div", { modifier: columns }, () => {
    PhotoGallery(title, listing.media);
    Column({ modifier: details, verticalArrangement: Arrangement.spacedBy(16) }, () => {
      Breadcrumbs({
        label: stringResource("listing_path"), moreLabel: stringResource("listing_path_more"),
        items: [{ label: stringResource("market_title"), href: "/marketplace" }, { label: stringResource(`listing_category_${category}`), href: listingAddress({ ...NO_FILTER, category }) }, { label: title }],
      });
      if (listing.isSold) Row(() => SoldBadge());
      ListingDetails({ title, heading: "h1", price: priceLabel(listing.price, locale), posted, category, condition, description });
      if (listing.isMine) OwnerActions(vm, listing);
      else ContactSeller(listing);
      OfferPanel({ offers, listing, onSold: () => vm.listing.refresh() });
      ShareActions({ title, path: `/marketplace/${listing.id}` });
    });
  });
};

const QUESTIONS = ["ask_available", "ask_pickup", "ask_price"] as const;

/** Writing is one press away, and what most people ask is already written. */
const ContactSeller = ({ seller, sellerRating, title, isSold }: Listing) => {
  const menuOpen = remember(() => mutableStateOf(false));
  const ask = (text: string) => {
    menuOpen.value = false;
    openChatWith(seller.id, text);
  };
  HorizontalDivider();
  SellerRow(seller, sellerRating);
  if (isSold) return ActionButton({ label: stringResource("listing_message"), icon: Icons.chat, onClick: () => openChatWith(seller.id), modifier: Modifier.fillMaxWidth() });
  SplitButton({
    onClick: () => openChatWith(seller.id), leadingIcon: () => Icon(Icons.chat, { size: 18 }), menuLabel: stringResource("listing_questions"),
    menuExpanded: menuOpen.value, onMenuExpandedChange: (expanded) => { menuOpen.value = expanded; },
    menu: () => {
      for (const question of QUESTIONS) {
        const text = stringResource(question, title);
        key(question, () => DropdownMenuItem({ onClick: () => ask(text) }, () => Text(stringResource(`${question}_short`))));
      }
    },
  }, () => Text(stringResource("listing_message")));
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
