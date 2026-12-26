import { stringResource } from "../../resources/common/strings.ts";

const MINUTE = 60_000, HOUR = 60 * MINUTE, DAY = 24 * HOUR;

/** Short age such as "5m" or "3h"; older than a week becomes a date. Only for content rendered in the browser. */
export const rememberTimeAgo = (iso: string, locale: string, now = Date.now()): string => {
  const age = now - Date.parse(iso);
  if (age < MINUTE) return stringResource("time_now");
  if (age < HOUR) return stringResource("time_minutes", Math.floor(age / MINUTE));
  if (age < DAY) return stringResource("time_hours", Math.floor(age / HOUR));
  if (age < 7 * DAY) return stringResource("time_days", Math.floor(age / DAY));
  const sameYear = new Date(iso).getFullYear() === new Date(now).getFullYear();
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", ...(!sameYear && { year: "numeric" }) }).format(new Date(iso));
};

export const formatDateTime = (iso: string, locale: string): string =>
  new Intl.DateTimeFormat(locale, { dateStyle: "full", timeStyle: "short" }).format(new Date(iso));

/** 1234 becomes "1.2K" in English, and what people write instead in other languages. */
export const formatCount = (n: number, locale: string): string =>
  new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 }).format(n);
