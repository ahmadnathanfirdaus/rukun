import type { FieldErrors } from "../../domain/people/people.ts";
import { stringResource } from "../../resources/people/profile-editor/strings.ts";

const ERROR = {
  required: "error_required", invalid: "error_invalid", too_long: "error_too_long", too_short: "error_too_short",
  taken: "error_invalid", wrong: "error_invalid",
} as const;

export const errorText = (code: FieldErrors[string] | undefined): string | null => (code ? stringResource(ERROR[code]) : null);
