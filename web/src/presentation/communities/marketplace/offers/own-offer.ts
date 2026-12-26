import { Arrangement, Column, Form, Modifier, remember, rememberLocale } from "compose-typescript";
import { Button, Colors, Rating, Surface, Text, TextArea, Timeline, type TimelineItem } from "compose-typescript/ui";
import type { Offer } from "rukun-contract";
import { OFFER_LIMITS } from "../../../../domain/communities/marketplace/offer.ts";
import { stringResource } from "../../../../resources/communities/offers/strings.ts";
import { stringResource as sharedString } from "../../../../resources/communities/strings.ts";
import { ActionButton } from "../../../shared/buttons.ts";
import { Icons } from "../../../shared/icons.ts";
import { Type } from "../../../theme/theme.ts";
import { formatMoment } from "../../dates.ts";
import { FormProblem } from "../../form-dialog.ts";
import { priceLabel } from "../price.ts";
import { OfferIcon } from "./offer-panel.ts";
import type { OffersViewModel } from "./offers-view-model.ts";
import { ReviewStars } from "./review-stars.ts";

/** The offer of a buyer, and what became of it. */
export const OwnOffer = (vm: OffersViewModel, offer: Offer) => {
  const isBusy = vm.busyOffer.value === offer.id;
  Surface({ modifier: Modifier.fillMaxWidth().padding(14) }, () => {
    Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(12) }, () => {
      Timeline({ label: stringResource("offer_course"), items: courseOf(offer) });
      if (offer.status === "waiting" || offer.status === "accepted") {
        ActionButton({ label: stringResource("offer_withdraw"), loading: isBusy, onClick: () => vm.answer(offer, "withdrawn") });
      }
      if (offer.status === "done") {
        if (offer.review) ReviewStars(offer.review);
        else WriteReview(vm, offer);
      }
    });
  });
};

const courseOf = (offer: Offer): TimelineItem[] => {
  const locale = rememberLocale();
  const at = (iso: string) => ({ time: formatMoment(iso, locale), dateTime: iso });
  const { status, note, answeredAt, doneAt } = offer;
  return [
    {
      id: "made", title: stringResource("course_made", priceLabel(offer.price, locale)), ...at(offer.createdAt), icon: () => OfferIcon(Icons.tag),
      content: note ? () => Text(`“${note}”`, { as: "p", style: Type.body, color: Colors.muted }) : undefined,
    },
    ...(status === "waiting" ? [{ id: "waiting", title: stringResource("course_waiting") }] : []),
    // A sale that is done was accepted first, also when both happened at once.
    ...(answeredAt ? [{
      id: "answered", title: stringResource(status === "declined" ? "course_declined" : status === "withdrawn" ? "course_withdrawn" : "course_accepted"), ...at(answeredAt),
      icon: () => OfferIcon(status === "declined" || status === "withdrawn" ? Icons.close : Icons.check), color: status === "declined" ? Colors.error : undefined,
    }] : []),
    ...(status === "accepted" ? [{ id: "meeting", title: stringResource("course_meet") }] : []),
    ...(doneAt ? [{ id: "done", title: stringResource("course_done"), ...at(doneAt), icon: () => OfferIcon(Icons.store), color: Colors.success }] : []),
  ];
};

const WriteReview = (vm: OffersViewModel, offer: Offer) => {
  const form = remember(vm, offer.id, () => vm.reviewForm(offer));
  const { value, onValueChange, error, name } = form.field("stars");
  Form({ state: form, label: stringResource("review_write"), modifier: Modifier.fillMaxWidth() }, () => {
    Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(12) }, () => {
      Column({ verticalArrangement: Arrangement.spacedBy(4) }, () => {
        Rating({ label: stringResource("review_stars"), name, value, onValueChange, size: 32, required: true, valueText: (stars, max) => stringResource("stars_of", stars, max) });
        if (error) Text(error, { as: "p", style: Type.small, color: Colors.error, modifier: Modifier.attr("role", "alert") });
      });
      TextArea({ label: stringResource("review_text"), rows: 3, maxLength: OFFER_LIMITS.review, ...form.field("text") });
      FormProblem(form);
      Button({ type: "submit", size: "small", loading: form.isSubmitting, loadingLabel: sharedString("saving") }, () => Text(stringResource("review_send")));
    });
  });
};
