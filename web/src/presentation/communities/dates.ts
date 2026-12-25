import { dateOf, datePartsOf, formatDate, formatDateTime, formatDateTimeRange, localDateTimeAt, systemTimeZone, timeZoneLabel, todayIn } from "compose-typescript/date";

/** What the clock of the viewer shows at a moment. Everything here is told in their time zone, wherever it takes place. */
const localTime = (iso: string) => localDateTimeAt(iso, systemTimeZone());

/** "12 Januari 2026" */
export const formatDay = (iso: string, locale: string): string => formatDate(dateOf(localTime(iso)), locale);

/** "Sab, 12 Jan, 19.00", with the year only when it is not this one. */
export const formatMoment = (iso: string, locale: string, now = Date.now()): string => {
  const time = localTime(iso);
  const isThisYear = time.slice(0, 4) === todayIn(systemTimeZone(), now).slice(0, 4);
  return formatDateTime(time, locale, { date: { weekday: "short", day: "numeric", month: "short", ...(!isThisYear && { year: "numeric" }) } });
};

/** Start and end, without repeating the day when both fall on the same one. */
export const formatSpan = (start: string, end: string | null, locale: string): string =>
  (end ? formatDateTimeRange(localTime(start), localTime(end), locale, { date: "full" }) : formatDateTime(localTime(start), locale, { date: "full" }));

/** The two lines of a calendar page: short month and day. */
export const calendarPage = (iso: string, locale: string): { month: string; day: string } => {
  const date = dateOf(localTime(iso));
  return { month: formatDate(date, locale, { month: "short" }), day: String(datePartsOf(date).day) };
};

/** "WIB (Asia/Jakarta)" */
export const viewerTimeZone = (iso: string, locale: string): string => timeZoneLabel(systemTimeZone(), locale, iso);
