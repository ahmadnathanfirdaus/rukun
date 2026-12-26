import { Alignment, Arrangement, Column, Element, Link, Modifier, Row, key, rememberViewModel } from "compose-typescript";
import { Text } from "compose-typescript/ui";
import { events, groups } from "../../di/communities.ts";
import { stringResource as commonString } from "../../resources/common/strings.ts";
import { stringResource } from "../../resources/communities/home/strings.ts";
import { Card } from "../shared/card.ts";
import { RowSkeletons } from "../shared/states.ts";
import { Type } from "../theme/theme.ts";
import { EventLine } from "./events/event-line.ts";
import { GroupLink } from "./groups/group-link.ts";
import { ShortListViewModel } from "./short-list-view-model.ts";

const GROUPS_SHOWN = 5;
const EVENTS_SHOWN = 2;

export const GroupShortcuts = () => {
  const vm = rememberViewModel(() => new ShortListViewModel((signal) => groups.mine(null, signal, GROUPS_SHOWN)));
  const items = vm.items.value;
  if (!items) return RowSkeletons(2);
  if (!items.length) return;
  Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(4) }, () => {
    SectionTitle(stringResource("groups_yours"), "/groups");
    Element("ul", { modifier: Modifier.fillMaxWidth() }, () => {
      for (const group of items.slice(0, GROUPS_SHOWN)) key(group.id, () => Element("li", {}, () => GroupLink(group)));
    });
  });
};

export const UpcomingEvents = () => {
  const vm = rememberViewModel(() => new ShortListViewModel((signal) => events.list("upcoming", null, signal, EVENTS_SHOWN)));
  const items = vm.items.value;
  if (items && !items.length) return;
  Card(() => {
    SectionTitle(stringResource("events_next"), "/events");
    if (!items) return RowSkeletons(1);
    Element("ul", { modifier: Modifier.fillMaxWidth() }, () => {
      for (const event of items.slice(0, EVENTS_SHOWN)) key(event.id, () => Element("li", {}, () => EventLine(event)));
    });
  }, Modifier.padding(12));
};

const SectionTitle = (title: string, href: string) => {
  Row({ modifier: Modifier.fillMaxWidth().padding({ horizontal: 8 }), horizontalArrangement: Arrangement.SpaceBetween, verticalAlignment: Alignment.CenterVertically }, () => {
    Text(title, { as: "h2", style: Type.title });
    Link({ href, contentDescription: `${commonString("see_all")}: ${title}`, modifier: Modifier.css({ "text-decoration": "none" }) }, () =>
      Text(commonString("see_all"), { style: Type.small }));
  });
};
