import { pageLanguage } from "../../resources/locales.ts";
import { getString } from "../../resources/people/profile-editor/strings.ts";
import type { SayProblem } from "../shared/domain-rules.ts";

const ERROR = {
  required: "error_required", invalid: "error_invalid", too_long: "error_too_long", too_short: "error_too_short",
  taken: "error_invalid", wrong: "error_invalid",
} as const;

export const sayProblem: SayProblem = (_field, code) => getString(pageLanguage(), ERROR[code]);
