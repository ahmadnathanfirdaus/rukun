import { Arrangement, Column, Link, Row, rememberLocale } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import type { EventSummary } from "rukun-contract";
import { stringResource } from "../../../resources/communities/home/strings.ts";
import { Modifier } from "../../theme/modifier.ts";
import { Type } from "../../theme/theme.ts";
import { formatMoment } from "../dates.ts";
import { DateBadge } from "./date-badge.ts";

/** Date and title on one line, for the home page and next to the calendar. Its texts are those of the home page, which loads no others. */
export const EventLine = (event: EventSummary) => {
  const locale = rememberLocale();
  Link({
    href: `/events/${event.id}`,
    modifier: Modifier.plainLink().quietRow().fillMaxWidth().css({ display: "block" }),
  }, () => {
    Row({ horizontalArrangement: Arrangement.spacedBy(12) }, () => {
      DateBadge(event.startsAt);
      Column({ modifier: Modifier.weight(1) }, () => {
        Text(event.title, { style: Type.strong, maxLines: 2 });
        if (event.isCancelled) Text(stringResource("event_cancelled"), { style: Type.small, fontWeight: 600, color: Colors.error });
        Text(formatMoment(event.startsAt, locale), { style: Type.small, color: Colors.muted });
        Text(event.place, { style: Type.small, color: Colors.muted, maxLines: 1 });
      });
    });
  });
};
