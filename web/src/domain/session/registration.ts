import type { Credentials, Registration } from "rukun-contract";
import type { FieldErrors } from "./session.ts";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;
const MIN_AGE = 13;
/** The backend refuses anything before this. */
export const OLDEST_BIRTHDAY = "1900-01-01";

export const validateCredentials = ({ email, password }: Credentials): FieldErrors => {
  const errors: FieldErrors = {};
  if (!email.trim()) errors.email = "required";
  else if (!EMAIL.test(email.trim())) errors.email = "invalid";
  if (!password) errors.password = "required";
  return errors;
};

const ageOn = (birthday: Date, today: Date): number => {
  const hadBirthday = today.getMonth() > birthday.getMonth() ||
    (today.getMonth() === birthday.getMonth() && today.getDate() >= birthday.getDate());
  return today.getFullYear() - birthday.getFullYear() - (hadBirthday ? 0 : 1);
};

/** The last name may stay empty, as many Indonesians have a single name. Same rules as the backend, so most mistakes show before sending. */
export const validateRegistration = (r: Registration, today = new Date()): FieldErrors => {
  const errors = validateCredentials(r);
  if (r.password && r.password.length < MIN_PASSWORD) errors.password = "too_short";
  if (!r.firstName.trim()) errors.firstName = "required";
  const birthday = new Date(`${r.birthday}T00:00:00`);
  if (!r.birthday) errors.birthday = "required";
  else if (Number.isNaN(birthday.getTime()) || ageOn(birthday, today) < MIN_AGE) errors.birthday = "invalid";
  return errors;
};
