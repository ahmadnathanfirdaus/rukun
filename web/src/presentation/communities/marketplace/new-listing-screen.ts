import { Arrangement, Column, Element, Form, Modifier, rememberLocale, rememberNavigationBlocker } from "compose-typescript";
import { Colors, Select, Text, TextArea, TextField, ToggleButton } from "compose-typescript/ui";
import { LISTING_CATEGORIES, LISTING_CONDITIONS, LISTING_LIMITS, parsePrice, type ListingDraft } from "../../../domain/communities/marketplace/listing.ts";
import { stringResource as marketString } from "../../../resources/communities/marketplace/strings.ts";
import { stringResource } from "../../../resources/communities/sell/strings.ts";
import { stringResource as sharedString } from "../../../resources/communities/strings.ts";
import { Card } from "../../shared/card.ts";
import { SidebarPage } from "../../shared/columns.ts";
import { FieldTexts } from "../../shared/field-texts.ts";
import { FormSteps } from "../../shared/form-steps.ts";
import { rememberMe } from "../../shell/locals.ts";
import { Type } from "../../theme/theme.ts";
import { DiscardQuestion, FormProblem } from "../form-dialog.ts";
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
  DiscardQuestion(blocker.pending !== null, blocker.stay, blocker.proceed);
};

const ListingForm = (vm: NewListingViewModel) => {
  const { form } = vm;
  FieldTexts(() => Form({ state: form, label: stringResource("sell_title"), modifier: Modifier.fillMaxWidth() }, () => {
    Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(16) }, () => {
      FormSteps({
        label: stringResource("sell_steps"), form, submitLabel: stringResource("sell_submit"), submittingLabel: sharedString("saving"), canSubmit: !vm.photos.isBusy,
        steps: [
          { id: "photos", label: stringResource("sell_step_photos"), fields: ["mediaIds", "title"], content: () => PhotoStep(vm) },
          { id: "details", label: stringResource("sell_step_details"), fields: ["category", "condition", "description"], content: () => DetailStep(vm) },
          { id: "price", label: stringResource("sell_step_price"), fields: ["price", "city"], content: () => PriceStep(vm) },
        ],
      });
      FormProblem(form);
    });
  }));
};

const PhotoStep = (vm: NewListingViewModel) => {
  PhotoPicker(vm);
  TextField({ label: stringResource("sell_name"), required: true, maxLength: LISTING_LIMITS.title, autocomplete: "off", ...vm.form.field("title") });
};

const DetailStep = ({ form }: NewListingViewModel) => {
  const { value: category, onValueChange: setCategory, ...aboutCategory } = form.field("category");
  const { value: condition, onValueChange: setCondition, ...aboutCondition } = form.field("condition");
  Select({
    ...aboutCategory, label: marketString("listing_category"), required: true, placeholder: stringResource("sell_category_none"),
    options: LISTING_CATEGORIES.map((value) => ({ value, label: marketString(`listing_category_${value}`) })),
    value: category, onValueChange: (v) => setCategory(v as ListingDraft["category"]),
  });
  Select({
    ...aboutCondition, label: marketString("listing_condition"), required: true, placeholder: stringResource("sell_condition_none"),
    options: LISTING_CONDITIONS.map((value) => ({ value, label: marketString(`listing_condition_${value}`) })),
    value: condition, onValueChange: (v) => setCondition(v as ListingDraft["condition"]),
  });
  TextArea({ label: marketString("listing_description"), rows: 5, maxLength: LISTING_LIMITS.description, ...form.field("description") });
};

/** The hint repeats the amount the way buyers will see it. */
const PriceStep = ({ form }: NewListingViewModel) => {
  const locale = rememberLocale();
  const amount = parsePrice(form.values.price);
  const isFree = amount === 0;
  TextField({
    ...priceField(locale), label: stringResource("sell_price"), required: true,
    supportingText: amount === null ? stringResource("sell_price_hint") : priceLabel(amount, locale), ...form.field("price"),
  });
  ToggleButton({ checked: isFree, size: "small", variant: "outlined", onCheckedChange: (free) => form.set("price", free ? "0" : ""), modifier: Modifier.css({ "align-self": "flex-start" }) }, () => Text(stringResource("sell_free")));
  CityField(form.field("city"));
};

/** What buyers will see, updated with every key press. */
const ListingPreview = (vm: NewListingViewModel) => {
  const locale = rememberLocale();
  const me = rememberMe();
  const { title, price, city, category, condition, description } = vm.form.values;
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
