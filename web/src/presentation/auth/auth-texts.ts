import { Modifier } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import type { FieldErrors } from "../../domain/session/session.ts";
import { stringResource } from "../../resources/auth/strings.ts";
import { Type } from "../theme/theme.ts";
import type { AuthNotice } from "./auth-view-models.ts";

const ERROR = {
  required: "error_required", invalid: "error_invalid", too_long: "error_too_long", too_short: "error_too_short",
  taken: "error_taken", wrong: "error_wrong",
} as const;

export const errorText = (field: string, code: FieldErrors[string] | undefined): string | null => {
  if (!code) return null;
  return stringResource(field === "birthday" && code !== "required" ? "error_age" : ERROR[code]);
};

export const AuthNoticeText = (notice: AuthNotice) => {
  if (notice) Text(stringResource(notice), { as: "p", style: Type.body, color: Colors.error, modifier: Modifier.attr("role", "alert") });
};
