import { stringResource } from "../../../resources/communities/marketplace/strings.ts";

/** 1500000 becomes "Rp 1.500.000", or "Rp 1,500,000" in English. */
export const formatRupiah = (price: number, locale: string): string =>
  new Intl.NumberFormat(locale, { style: "currency", currency: "IDR", currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 }).format(price);

/** Short enough for a slider: "Rp 2,5 jt", or "Rp 2.5M" in English. */
export const formatShortRupiah = (price: number, locale: string): string =>
  new Intl.NumberFormat(locale, { style: "currency", currency: "IDR", currencyDisplay: "narrowSymbol", notation: "compact", maximumFractionDigits: 1 }).format(price);

/** Like formatRupiah(), but 0 means the item is given away. Call it while composing. */
export const priceLabel = (price: number, locale: string): string => (price === 0 ? stringResource("listing_free") : formatRupiah(price, locale));
