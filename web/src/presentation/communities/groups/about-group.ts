import { Alignment, Arrangement, Column, Icon, Modifier, Row, rememberLocale } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import type { Group } from "rukun-contract";
import { stringResource } from "../../../resources/communities/groups/strings.ts";
import { Card } from "../../shared/card.ts";
import { Icons } from "../../shared/icons.ts";
import { Type } from "../../theme/theme.ts";
import { formatDay } from "../dates.ts";
import { FriendStack } from "../friend-stack.ts";
import { groupCategoryLabel } from "./group-texts.ts";

export const AboutGroup = (group: Group) => {
  const locale = rememberLocale();
  Card(() => {
    Text(stringResource("group_about"), { as: "h2", style: Type.title });
    Text(group.description || stringResource("group_no_description"), {
      as: "p", style: Type.body, color: group.description ? undefined : Colors.muted, modifier: Modifier.css({ "white-space": "pre-line" }),
    });
    AboutLine({
      icon: group.isPrivate ? Icons.lock : Icons.globe,
      title: stringResource(group.isPrivate ? "group_private" : "group_public"),
      body: stringResource(group.isPrivate ? "group_private_body" : "group_public_body"),
    });
    AboutLine({ icon: Icons.groups, title: groupCategoryLabel(group.category), body: stringResource("group_activity", new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(group.postsPerDay)) });
    AboutLine({ icon: Icons.calendar, title: stringResource("group_created", formatDay(group.createdAt, locale)) });
    if (group.friendsInGroup.length) {
      Text(stringResource("group_friends"), { as: "h3", style: Type.strong });
      FriendStack(group.friendsInGroup);
    }
  });
};

const AboutLine = (p: { icon: string | string[]; title: string; body?: string }) => {
  Row({ horizontalArrangement: Arrangement.spacedBy(12), verticalAlignment: Alignment.Top }, () => {
    Icon(p.icon, { size: 20, modifier: Modifier.color(Colors.muted) });
    Column({ modifier: Modifier.weight(1) }, () => {
      Text(p.title, { style: Type.strong });
      if (p.body) Text(p.body, { style: Type.small, color: Colors.muted });
    });
  });
};
