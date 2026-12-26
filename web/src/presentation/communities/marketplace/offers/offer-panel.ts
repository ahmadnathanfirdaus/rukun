import { Arrangement, Column, Icon, Modifier, key, rememberViewModel } from "compose-typescript";
import { Colors, HorizontalDivider, SkeletonText, Text } from "compose-typescript/ui";
import type { Offer } from "rukun-contract";
import { stringResource } from "../../../../resources/communities/offers/strings.ts";
import { ActionButton } from "../../../shared/buttons.ts";
import { Icons } from "../../../shared/icons.ts";
import { ErrorNotice } from "../../../shared/states.ts";
import { Type } from "../../../theme/theme.ts";
import { rememberNotify } from "../../notices.ts";
import { MakeOffer } from "./make-offer.ts";
import { OwnOffer } from "./own-offer.ts";
import { ReceivedOffer } from "./received-offer.ts";
import { OffersViewModel, type OffersOptions } from "./offers-view-model.ts";

/** Offers for one listing. The seller answers them, and a buyer follows their own. */
export const OfferPanel = (options: Omit<OffersOptions, "notify">) => {
  const notify = rememberNotify();
  const vm = rememberViewModel(() => new OffersViewModel({ ...options, notify }));
  const { listing } = options;
  const state = vm.offers.state.value;
  HorizontalDivider();
  Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(12) }, () => {
    Text(stringResource(listing.isMine ? "offers_received" : "offers_own"), { as: "h2", style: Type.title });
    if (state.status === "loading") return SkeletonText({ lines: 2 });
    if (state.status === "error") return ErrorNotice(() => vm.offers.refresh());
    if (listing.isMine) Received(vm, state.data);
    else Made(vm, state.data);
  });
  if (!listing.isMine) MakeOffer(vm, listing);
};

const Received = (vm: OffersViewModel, offers: readonly Offer[]) => {
  if (!offers.length) return Quiet(stringResource("offers_none"));
  // Those that wait for an answer come first; the rest stays in the order of the server.
  const sorted = [...offers].sort((a, b) => Number(b.status === "waiting") - Number(a.status === "waiting"));
  for (const offer of sorted) key(offer.id, () => ReceivedOffer(vm, offer));
};

const Made = (vm: OffersViewModel, offers: readonly Offer[]) => {
  if (vm.canMake(offers)) {
    if (!offers.length) Quiet(stringResource("offers_explained"));
    ActionButton({ label: stringResource("offer_make"), icon: Icons.tag, tone: "soft", onClick: () => vm.startMaking(), modifier: Modifier.fillMaxWidth() });
  }
  for (const offer of offers) key(offer.id, () => OwnOffer(vm, offer));
};

const Quiet = (text: string) => Text(text, { as: "p", style: Type.body, color: Colors.muted });

export const OfferIcon = (icon: string | string[]) => Icon(icon, { size: 16 });
