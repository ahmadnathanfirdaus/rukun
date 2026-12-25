import type { ValidationErrors } from "rukun-contract";

export type FieldErrors = ValidationErrors["fields"];
/** Outcome of submitting a form: saved, rejected per field, or not reached at all. */
export type SaveResult<T> = { outcome: "ok"; value: T } | { outcome: "invalid"; errors: FieldErrors } | { outcome: "unavailable" };

/** Names and titles shorter than this say nothing. */
export const MIN_NAME = 3;

/** Collects the errors of required text fields. */
export const checkText = (values: Record<string, string>, limits: Record<string, number>, least: Record<string, number> = {}): FieldErrors => {
  const errors: FieldErrors = {};
  for (const [field, value] of Object.entries(values)) {
    if (!value.trim()) errors[field] = "required";
    else if (value.trim().length > limits[field]) errors[field] = "too_long";
    else if (value.trim().length < (least[field] ?? 0)) errors[field] = "too_short";
  }
  return errors;
};
