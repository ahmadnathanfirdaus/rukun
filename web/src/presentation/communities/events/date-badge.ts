import { Column, Alignment, Modifier, rememberLocale, type ModifierChain } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import { Tones } from "../../theme/theme.ts";
import { calendarPage } from "../dates.ts";

/** Small calendar page. Hidden from screen readers, because the full date is always written next to it. */
export const DateBadge = (startsAt: string, modifier?: ModifierChain) => {
  const { month, day } = calendarPage(startsAt, rememberLocale());
  Column({
    horizontalAlignment: Alignment.CenterHorizontally,
    modifier: Modifier.width("3.25rem").background(Colors.surface).borderRadius(8).shadow(Tones.shadow).border(1, Colors.outline).clip()
      .css({ "flex-shrink": "0" }).attr("aria-hidden", "true").then(modifier),
  }, () => {
    Text(month, {
      fontSize: "0.75rem", fontWeight: 700, color: "#ffffff", textAlign: "center",
      modifier: Modifier.fillMaxWidth().background(Tones.badge).padding({ vertical: 1 }),
    });
    Text(day, { fontSize: "1.375rem", fontWeight: 700, softWrap: false, modifier: Modifier.css({ "line-height": "1.45" }) });
  });
};
