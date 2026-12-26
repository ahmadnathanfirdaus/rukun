import type { EventSummary } from "rukun-contract";

const stamp = (iso: string): string => new Date(iso).toISOString().replace(/[-:]|\.\d+/g, "");
/** Commas, semicolons, and line ends mean something in these files. */
const text = (value: string): string => value.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
/** No line may be longer than 75 bytes; the rest goes on after a space. */
const fold = (line: string): string => {
  const encoder = new TextEncoder();
  let [folded, length] = ["", 0];
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (length + size > 74) [folded, length] = [`${folded}\r\n `, 1];
    folded += char;
    length += size;
  }
  return folded;
};

/** An event for the calendar app of the device, as an .ics file (RFC 5545). `url` is its page. */
export const toCalendarFile = (event: Pick<EventSummary, "id" | "title" | "place" | "startsAt"> & { endsAt: string | null; description: string }, url: string, now: Date): string => [
  "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Rukun//Events//EN", "BEGIN:VEVENT",
  `UID:event-${event.id}@rukun`, `DTSTAMP:${stamp(now.toISOString())}`, `DTSTART:${stamp(event.startsAt)}`,
  ...(event.endsAt ? [`DTEND:${stamp(event.endsAt)}`] : []),
  `SUMMARY:${text(event.title)}`, `LOCATION:${text(event.place)}`, ...(event.description ? [`DESCRIPTION:${text(event.description)}`] : []), `URL:${url}`,
  "END:VEVENT", "END:VCALENDAR", "",
].map(fold).join("\r\n");
