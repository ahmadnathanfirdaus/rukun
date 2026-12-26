import type { Credentials, Interest, ProfileUpdate } from "rukun-contract";
import { createReader } from "../../shared/validation.ts";
import { INTERESTS, MAX_INTERESTS } from "./interests.ts";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
/** A plain path under /media/: no "..", no query, no other site. */
const PICTURE_URL = /^\/media\/(?:[\w-]+\/)*[\w-]+\.\w+$/;
const PASSWORD = { min: 8, max: 200 };
const MIN_AGE = 13;
const OLDEST_BIRTHDAY = "1900-01-01";

type Input = Record<string, unknown>;
type Reader = ReturnType<typeof createReader>;

const collapseSpaces = (text: string): string => text.replace(/\s+/g, " ");

/** Not trimmed: spaces are part of a password. */
const readPassword = (reader: Reader, field: string, min = 1): string => {
  const value = reader.raw(field);
  if (typeof value !== "string" || !value) {
    reader.fail(field, "required");
    return "";
  }
  if (value.length < min) reader.fail(field, "too_short");
  if (value.length > PASSWORD.max) reader.fail(field, "too_long");
  return value;
};

const isRealDate = (value: string): boolean => {
  const time = ISO_DATE.test(value) ? Date.parse(value) : NaN;
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value);
};
const readBirthday = (reader: Reader, now: number): string => {
  const birthday = reader.text("birthday", { max: 10 });
  const today = new Date(now).toISOString();
  const latest = `${Number(today.slice(0, 4)) - MIN_AGE}${today.slice(4, 10)}`;
  if (birthday && (!isRealDate(birthday) || birthday < OLDEST_BIRTHDAY || birthday > latest)) reader.fail("birthday", "invalid");
  return birthday;
};

const readInterests = (reader: Reader): Interest[] => {
  const value = reader.raw("interests") ?? [];
  if (!Array.isArray(value) || value.some((v) => !INTERESTS.includes(v))) reader.fail("interests", "invalid");
  else if (value.length > MAX_INTERESTS) reader.fail("interests", "too_long");
  else return INTERESTS.filter((interest) => value.includes(interest));
  return [];
};

export const parseCredentials = (input: Input): Credentials => {
  const reader = createReader(input);
  const credentials = { email: reader.text("email", { max: 254 }), password: readPassword(reader, "password") };
  reader.done();
  return credentials;
};

export interface NewAccount extends Credentials {
  name: string;
  birthday: string;
  city: string | null;
  interests: Interest[];
}
/** The last name may be empty, because many Indonesians have a single name. */
export const parseRegistration = (input: Input, now: number): NewAccount => {
  const reader = createReader(input);
  const firstName = reader.text("firstName", { max: 50 });
  const lastName = reader.text("lastName", { max: 50, optional: true });
  const email = reader.text("email", { max: 254 }).toLowerCase();
  if (email && !EMAIL.test(email)) reader.fail("email", "invalid");
  const password = readPassword(reader, "password", PASSWORD.min);
  const birthday = readBirthday(reader, now);
  const city = reader.text("city", { max: 100, optional: true }) || null;
  const interests = readInterests(reader);
  reader.done();
  return { name: collapseSpaces(`${firstName} ${lastName}`).trim(), email, password, birthday, city, interests };
};

export const parsePasswordChange = (input: Input): { current: string; next: string } => {
  const reader = createReader(input);
  const change = { current: readPassword(reader, "current"), next: readPassword(reader, "next", PASSWORD.min) };
  reader.done();
  return change;
};

/** Only the fields that were sent end up in the result. null or an empty text clears an optional one. */
export const parseProfileUpdate = (input: Input): ProfileUpdate => {
  const reader = createReader(input);
  const update: ProfileUpdate = {};
  const text = (field: string, max: number, optional = true): string => {
    const value = reader.raw(field);
    if (value !== null && typeof value !== "string") reader.fail(field, "invalid");
    return reader.text(field, { max, optional });
  };

  if (reader.has("name")) update.name = collapseSpaces(text("name", 100, false));
  if (reader.has("bio")) update.bio = text("bio", 500);
  for (const field of ["work", "education", "city", "hometown"] as const) {
    if (reader.has(field)) update[field] = text(field, 100) || null;
  }
  for (const field of ["avatarUrl", "coverUrl"] as const) {
    if (!reader.has(field)) continue;
    const url = text(field, 300, false);
    if (url && !PICTURE_URL.test(url)) reader.fail(field, "invalid");
    update[field] = url;
  }
  if (reader.has("interests")) update.interests = readInterests(reader);
  reader.done();
  return update;
};
