import { pageLanguage } from "../../resources/locales.ts";
import { getString } from "../../resources/communities/strings.ts";
import type { SayProblem } from "../shared/domain-rules.ts";

/** Fields whose problem needs a better explanation than the general one for that code. */
const SPECIFIC = {
  "startsAt.required": "error_starts_required",
  "startsAt.invalid": "error_starts_invalid",
  "endsAt.required": "error_ends_required",
  "endsAt.invalid": "error_ends_invalid",
  "price.invalid": "error_price_invalid",
  // The whole form: only photos can hold it back.
  ".invalid": "error_photos_invalid",
  "mediaIds.required": "error_photos_required",
  "mediaIds.invalid": "error_photos_invalid",
  "mediaIds.too_long": "error_photos_too_long",
} as const;
const GENERAL = {
  required: "error_required", invalid: "error_invalid", wrong: "error_invalid",
  too_long: "error_too_long", too_short: "error_too_short", taken: "error_taken",
} as const;

/** Explanation for one field, in the language of the page. */
export const sayProblem: SayProblem = (field, code) =>
  getString(pageLanguage(), SPECIFIC[`${field}.${code}` as keyof typeof SPECIFIC] ?? GENERAL[code] ?? "error_invalid");
