import { Arrangement, Column, Element, Form, Modifier, rememberLocale, rememberNavigationBlocker } from "compose-typescript";
import { AlertDialog, Colors, Select, Text, TextArea, TextField } from "compose-typescript/ui";
import { LISTING_CATEGORIES, LISTING_CONDITIONS, LISTING_LIMITS, parsePrice, type ListingDraft } from "../../../domain/communities/marketplace/listing.ts";
import { stringResource as marketString } from "../../../resources/communities/marketplace/strings.ts";
import { stringResource } from "../../../resources/communities/sell/strings.ts";
import { stringResource as sharedString } from "../../../resources/communities/strings.ts";
import { Card } from "../../shared/card.ts";
import { SidebarPage } from "../../shared/columns.ts";
import { rememberMe } from "../../shell/locals.ts";
import { Type } from "../../theme/theme.ts";
import { SubmitButton } from "../form-dialog.ts";
import { fieldError } from "../field-error.ts";
import { SideColumn } from "../side-menu.ts";
import { CityField } from "./city-field.ts";
import { ListingDetails, SellerRow } from "./listing-details.ts";
import type { NewListingViewModel } from "./new-listing-view-model.ts";
import { PhotoGallery } from "./photo-gallery.ts";
import { PhotoPicker } from "./photo-picker.ts";
import { priceField } from "./price-fields.ts";
import { priceLabel } from "./price.ts";

export const NewListingScreen = (vm: NewListingViewModel) => {
  LeaveQuestion(vm.isStarted.value);
  SidebarPage(() => SideColumn(stringResource("sell_title"), () => ListingForm(vm)), () => ListingPreview(vm));
};

/** Links and the back button wait for an answer. Closing the tab brings up the question of the browser itself. */
const LeaveQuestion = (isStarted: boolean) => {
  const blocker = rememberNavigationBlocker(isStarted);
  AlertDialog({
    open: blocker.pending !== null, destructive: true,
    title: sharedString("discard_title"), text: sharedString("discard_body"),
    confirmLabel: sharedString("discard_confirm"), dismissLabel: sharedString("discard_keep"),
    onConfirm: blocker.proceed, onDismissRequest: blocker.stay,
  });
};

const ListingForm = (vm: NewListingViewModel) => {
  const { form } = vm;
  const values = form.values.value;
  const errors = form.errors.value;
  Form({ onSubmit: () => vm.submit(), label: stringResource("sell_title"), modifier: Modifier.fillMaxWidth() }, () => {
    Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(16) }, () => {
      PhotoPicker(vm);
      TextField({
        label: stringResource("sell_name"), name: "listing-title", required: true, maxLength: LISTING_LIMITS.title, autocomplete: "off",
        value: values.title, onValueChange: (title) => form.edit({ title }), error: fieldError(errors, "title"),
      });
      PriceField(vm);
      Select({
        label: marketString("listing_category"), required: true, placeholder: stringResource("sell_category_none"),
        options: LISTING_CATEGORIES.map((value) => ({ value, label: marketString(`listing_category_${value}`) })),
        value: values.category, onValueChange: (v) => form.edit({ category: v as ListingDraft["category"] }), error: fieldError(errors, "category"),
      });
      Select({
        label: marketString("listing_condition"), required: true, placeholder: stringResource("sell_condition_none"),
        options: LISTING_CONDITIONS.map((value) => ({ value, label: marketString(`listing_condition_${value}`) })),
        value: values.condition, onValueChange: (v) => form.edit({ condition: v as ListingDraft["condition"] }), error: fieldError(errors, "condition"),
      });
      CityField({ value: values.city, onValueChange: (city) => form.edit({ city }), error: fieldError(errors, "city") });
      TextArea({
        label: marketString("listing_description"), rows: 5, maxLength: LISTING_LIMITS.description,
        value: values.description, onValueChange: (description) => form.edit({ description }), error: fieldError(errors, "description"),
      });
      SubmitButton({ label: stringResource("sell_submit"), saving: form.saving.value, enabled: !vm.photos.isBusy });
    });
  });
};

/** The hint repeats the amount the way buyers will see it. */
const PriceField = (vm: NewListingViewModel) => {
  const locale = rememberLocale();
  const { form } = vm;
  const { price } = form.values.value;
  const amount = parsePrice(price);
  TextField({
    ...priceField(locale), label: stringResource("sell_price"), name: "listing-price", required: true,
    supportingText: amount === null ? stringResource("sell_price_hint") : priceLabel(amount, locale),
    value: price, onValueChange: (v) => form.edit({ price: v }), error: fieldError(form.errors.value, "price"),
  });
};

/** What buyers will see, updated with every key press. */
const ListingPreview = (vm: NewListingViewModel) => {
  const locale = rememberLocale();
  const me = rememberMe();
  const { title, price, city, category, condition, description } = vm.form.values.value;
  const amount = parsePrice(price);
  const name = title.trim() || stringResource("sell_preview_name");
  Element("section", { modifier: Modifier.fillMaxWidth().widthIn({ max: 760 }).css({ "margin-inline": "auto" }), attrs: { "aria-label": stringResource("sell_preview") } }, () => {
    Text(stringResource("sell_preview"), { as: "h2", style: Type.title, color: Colors.muted, modifier: Modifier.css({ "margin-bottom": "10px" }) });
    Card(() => {
      PhotoGallery(name, vm.photos.media);
      Column({ modifier: Modifier.fillMaxWidth().padding({ horizontal: 16, bottom: 16 }), verticalArrangement: Arrangement.spacedBy(16) }, () => {
        ListingDetails({
          title: name, heading: "h3",
          price: amount === null ? stringResource("sell_preview_price") : priceLabel(amount, locale),
          posted: city.trim() || null, category: category || null, condition: condition || null, description: description.trim(),
        });
        SellerRow(me);
      });
    }, Modifier.padding(0).clip());
  });
};
