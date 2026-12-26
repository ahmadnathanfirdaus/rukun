import { Arrangement, Column, Form, Modifier, mutableStateOf, remember, rememberLocale } from "compose-typescript";
import { Button, Colors, ModalBottomSheet, Text, TextArea, TextField } from "compose-typescript/ui";
import type { Listing } from "rukun-contract";
import { parsePrice } from "../../../../domain/communities/marketplace/listing.ts";
import { OFFER_LIMITS } from "../../../../domain/communities/marketplace/offer.ts";
import { stringResource } from "../../../../resources/communities/offers/strings.ts";
import { stringResource as sharedString } from "../../../../resources/communities/strings.ts";
import { Type } from "../../../theme/theme.ts";
import { DiscardQuestion, FormProblem } from "../../form-dialog.ts";
import { priceField } from "../price-fields.ts";
import { priceLabel } from "../price.ts";
import type { OffersViewModel } from "./offers-view-model.ts";

/** From below on phones, and a dialog where there is room for one. */
export const MakeOffer = (vm: OffersViewModel, listing: Listing) => {
  const locale = rememberLocale();
  const { form } = vm;
  const discarding = remember(() => mutableStateOf(false));
  const close = () => {
    if (form.isSubmitting) return;
    if (form.isChanged) discarding.value = true;
    else vm.isMaking.value = false;
  };
  const amount = parsePrice(form.values.price);
  ModalBottomSheet({
    open: vm.isMaking.value, onDismissRequest: close, label: stringResource("offer_make"), onWideScreens: "dialog", skipPartiallyExpanded: true, dragHandleLabel: stringResource("sheet_handle"),
    modifier: Modifier.padding({ horizontal: 20, bottom: 24, top: 8 }),
  }, () => {
    Form({ state: form, label: stringResource("offer_make"), modifier: Modifier.fillMaxWidth() }, () => {
      Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(16) }, () => {
        Column({ verticalArrangement: Arrangement.spacedBy(4) }, () => {
          Text(stringResource("offer_make"), { as: "h2", style: Type.section });
          Text(stringResource("offer_asked", listing.title, priceLabel(listing.price, locale)), { as: "p", style: Type.body, color: Colors.muted });
        });
        TextField({
          ...priceField(locale), label: stringResource("offer_price"), required: true, supportingText: amount === null ? undefined : priceLabel(amount, locale), ...form.field("price"),
        });
        TextArea({ label: stringResource("offer_note"), rows: 3, maxLength: OFFER_LIMITS.note, placeholder: stringResource("offer_note_example"), ...form.field("note") });
        FormProblem(form);
        Button({ type: "submit", loading: form.isSubmitting, loadingLabel: sharedString("saving"), modifier: Modifier.fillMaxWidth() }, () => Text(stringResource("offer_send")));
      });
    });
  });
  DiscardQuestion(discarding.value, () => { discarding.value = false; }, () => {
    discarding.value = false;
    vm.isMaking.value = false;
  });
};
