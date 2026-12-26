import { Arrangement, Column, Element, Image, Link, Modifier, rememberLocale } from "compose-typescript";
import { Colors, Skeleton, Text } from "compose-typescript/ui";
import type { EventResponse, EventSummary } from "rukun-contract";
import { stringResource } from "../../../resources/communities/events/strings.ts";
import { Card } from "../../shared/card.ts";
import { formatCount } from "../../shared/time.ts";
import { Type } from "../../theme/theme.ts";
import { formatMoment } from "../dates.ts";
import { DateBadge } from "./date-badge.ts";
import { ResponseButtons } from "./response-buttons.ts";

const plainLink = Modifier.color("inherit").css({ "text-decoration": "none" });
const cover = Modifier.fillMaxWidth().css({ "aspect-ratio": "2 / 1", "object-fit": "cover", "border-radius": "8px 8px 0 0" }).background(Colors.surfaceVariant);

/** Without `onRespond` the buttons are left out, for events that have started or were called off. */
export const EventCard = (event: EventSummary, onRespond?: (response: EventResponse) => void) => {
  const locale = rememberLocale();
  Card(() => {
    Element("div", { modifier: Modifier.fillMaxWidth().position("relative") }, () => {
      Image({ src: event.coverUrl, contentDescription: "", width: 1200, height: 450, modifier: cover });
      DateBadge(event.startsAt, Modifier.position("absolute", { left: 12, bottom: -14 }));
    });
    Column({ modifier: Modifier.fillMaxWidth().padding({ horizontal: 16, top: 8, bottom: 16 }).css({ flex: "1" }), verticalArrangement: Arrangement.spacedBy(4) }, () => {
      Text(formatMoment(event.startsAt, locale), { as: "time", style: Type.small, color: Colors.error, modifier: Modifier.attr("datetime", event.startsAt) });
      Link({ href: `/events/${event.id}`, modifier: plainLink.hover((m) => m.css({ "text-decoration": "underline" })) }, () =>
        Text(event.title, { as: "h3", style: Type.title, maxLines: 2 }));
      Text(event.place, { style: Type.small, color: Colors.muted, maxLines: 1 });
      if (event.isCancelled) CancelledLabel();
      else EventCounts(event);
      if (onRespond) Element("div", { modifier: Modifier.fillMaxWidth().css({ "margin-top": "auto", "padding-top": "10px" }) }, () => ResponseButtons(event, onRespond));
    });
  }, Modifier.padding(0).fillMaxHeight());
};

export const CancelledLabel = () => Text(stringResource("event_cancelled"), { style: Type.strong, color: Colors.error });

export const EventCounts = (event: EventSummary) => {
  const locale = rememberLocale();
  Text(stringResource("event_counts", formatCount(event.goingCount, locale), formatCount(event.interestedCount, locale)), { style: Type.small, color: Colors.muted });
};

export const EventCardSkeleton = () => {
  Card(() => {
    Skeleton({ modifier: Modifier.css({ height: "auto", "aspect-ratio": "2 / 1", "border-radius": "8px 8px 0 0" }) });
    Column({ modifier: Modifier.fillMaxWidth().padding({ horizontal: 16, bottom: 16 }), verticalArrangement: Arrangement.spacedBy(10) }, () => {
      Skeleton({ width: "40%", height: 12 });
      Skeleton({ width: "75%" });
      Skeleton({ height: 36 });
    });
  }, Modifier.padding(0));
};
