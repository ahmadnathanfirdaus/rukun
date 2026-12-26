import { Alignment, Arrangement, Column, Modifier, Row, rememberLocale } from "compose-typescript";
import { ButtonGroup, Colors, Surface, Text } from "compose-typescript/ui";
import type { Offer } from "rukun-contract";
import { stringResource } from "../../../../resources/communities/offers/strings.ts";
import { openChatWith } from "../../../messages/seams.ts";
import { AvatarLink, PersonLink } from "../../../shared/avatar.ts";
import { ActionButton } from "../../../shared/buttons.ts";
import { Icons } from "../../../shared/icons.ts";
import { rememberTimeAgo } from "../../../shared/time.ts";
import { Type } from "../../../theme/theme.ts";
import { priceLabel } from "../price.ts";
import type { OffersViewModel } from "./offers-view-model.ts";
import { ReviewStars } from "./review-stars.ts";

/** What somebody offers, for the seller. */
export const ReceivedOffer = (vm: OffersViewModel, offer: Offer) => {
  const locale = rememberLocale();
  const { buyer, price, note, status } = offer;
  const isBusy = vm.busyOffer.value !== null;
  Surface({ modifier: Modifier.fillMaxWidth().padding(14) }, () => {
    Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(10) }, () => {
      Row({ modifier: Modifier.fillMaxWidth(), wrap: true, verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(12) }, () => {
        AvatarLink(buyer, { size: 40 });
        Column({ modifier: Modifier.css({ flex: "1 1 120px", "min-width": "0" }) }, () => {
          PersonLink(buyer);
          Text(rememberTimeAgo(offer.createdAt, locale), { style: Type.small, color: Colors.muted });
        });
        Text(priceLabel(price, locale), { style: Type.title });
      });
      if (note) Text(note, { as: "p", style: Type.body });
      if (status !== "waiting") Text(stringResource(`received_${status}`), { style: Type.strong, color: status === "declined" || status === "withdrawn" ? Colors.muted : Colors.success });
      if (status === "waiting" || status === "accepted") {
        ButtonGroup({ label: stringResource("offer_answer", buyer.name) }, () => {
          if (status === "waiting") ActionButton({ label: stringResource("offer_accept"), icon: Icons.check, tone: "primary", enabled: !isBusy, onClick: () => vm.answer(offer, "accepted") });
          else ActionButton({ label: stringResource("offer_done"), icon: Icons.store, tone: "primary", enabled: !isBusy, onClick: () => vm.answer(offer, "done") });
          ActionButton({ label: stringResource("offer_decline"), enabled: !isBusy, onClick: () => vm.answer(offer, "declined") });
          ActionButton({ label: stringResource("offer_chat"), icon: Icons.chat, onClick: () => openChatWith(buyer.id) });
        });
      }
      if (offer.review) ReviewStars(offer.review);
    });
  });
};
