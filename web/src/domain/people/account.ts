import type { FieldErrors } from "./people.ts";

export interface PasswordForm {
  current: string;
  next: string;
  repeated: string;
}
export type ChangePasswordResult = { outcome: "ok" } | { outcome: "invalid"; errors: FieldErrors } | { outcome: "too_many" };

export interface AccountRepository {
  changePassword(current: string, next: string): Promise<ChangePasswordResult>;
}

export const MIN_PASSWORD = 8;

export const validatePasswordForm = ({ current, next, repeated }: PasswordForm): FieldErrors => {
  const errors: FieldErrors = {};
  if (!current) errors.current = "required";
  if (!next) errors.next = "required";
  else if (next.length < MIN_PASSWORD) errors.next = "too_short";
  if (!repeated) errors.repeated = "required";
  else if (repeated !== next) errors.repeated = "invalid";
  return errors;
};
