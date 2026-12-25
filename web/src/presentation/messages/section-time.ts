const DAY = 24 * 60 * 60_000;

const capitalize = (text: string) => text.charAt(0).toLocaleUpperCase() + text.slice(1);
const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

/** "14.20", "Yesterday 14.20", "Monday 14.20", or the full date for anything older than a week. */
export const formatSectionTime = (iso: string, locale: string, withDay: boolean, now = Date.now()): string => {
  const date = new Date(iso);
  const time = new Intl.DateTimeFormat(locale, { timeStyle: "short" }).format(date);
  if (!withDay) return time;
  const days = Math.round((startOfDay(new Date(now)) - startOfDay(date)) / DAY);
  if (days <= 1) return `${capitalize(new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(-days, "day"))} ${time}`;
  const options: Intl.DateTimeFormatOptions = days < 7
    ? { weekday: "long" }
    : { day: "numeric", month: "long", ...(date.getFullYear() !== new Date(now).getFullYear() && { year: "numeric" }) };
  return `${new Intl.DateTimeFormat(locale, options).format(date)} ${time}`;
};
