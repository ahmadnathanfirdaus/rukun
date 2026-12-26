import { Element, Grid, Modifier, NumberVisualTransformation, rememberLocale } from "compose-typescript";
import { Colors, RangeSlider, Text, TextField } from "compose-typescript/ui";
import { LISTING_LIMITS } from "../../../domain/communities/marketplace/listing.ts";
import { NO_LIMIT, PRICE_STOPS } from "../../../domain/communities/marketplace/price-scale.ts";
import { stringResource } from "../../../resources/communities/marketplace/strings.ts";
import { Type } from "../../theme/theme.ts";
import type { MarketplaceViewModel } from "./marketplace-view-model.ts";
import { formatRupiah, formatShortRupiah } from "./price.ts";

/** For a field that holds an amount in rupiah: plain digits as its value, grouped the way the language of the page does it. */
export const priceField = (locale: string) => ({
  prefix: "Rp", visualTransformation: NumberVisualTransformation({ locale }), maxLength: String(LISTING_LIMITS.price).length,
  inputMode: "numeric", autocomplete: "off",
}) as const;

/** The lowest and highest price, for typing an amount or sliding to one. */
export const PriceFilter = (vm: MarketplaceViewModel) => {
  const locale = rememberLocale();
  const { minPrice, maxPrice } = vm.draft.value;
  const problem = vm.priceProblem;
  const noLimit = stringResource("market_price_no_limit");
  const field = priceField(locale);

  Element("div", { modifier: Modifier.fillMaxWidth(), attrs: { role: "group", "aria-label": stringResource("market_price") } }, () => {
    RangeSlider({
      label: stringResource("market_price"), startLabel: stringResource("market_price_min"), endLabel: stringResource("market_price_max"),
      min: 0, max: NO_LIMIT, minDistance: 1, value: vm.stops,
      valueText: (stop) => (stop === NO_LIMIT ? noLimit : formatShortRupiah(PRICE_STOPS[stop], locale)),
      onValueChange: (stops) => vm.slide(stops), onValueChangeFinished: () => vm.apply(),
    });
    Grid({ columns: 2, gap: 8 }, () => {
      TextField({
        ...field, label: stringResource("market_price_min"), value: minPrice,
        onValueChange: (v) => vm.edit({ minPrice: v }), onSubmit: () => vm.apply(),
      });
      TextField({
        ...field, label: stringResource("market_price_max"), value: maxPrice,
        onValueChange: (v) => vm.edit({ maxPrice: v }), onSubmit: () => vm.apply(),
      });
    });
    if (problem) {
      Text(problem === "market_price_too_high" ? stringResource(problem, formatRupiah(LISTING_LIMITS.price, locale)) : stringResource(problem), {
        as: "p", style: Type.small, color: Colors.error, modifier: Modifier.attr("role", "alert").css({ "margin-top": "6px" }),
      });
    }
  });
};
