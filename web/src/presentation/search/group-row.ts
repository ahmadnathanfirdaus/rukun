import { Alignment, Arrangement, Column, Image, Link, Row, rememberLocale } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import type { GroupSummary } from "rukun-contract";
import { stringResource } from "../../resources/search/strings.ts";
import { formatCount } from "../shared/time.ts";
import { Modifier } from "../theme/modifier.ts";
import { Type } from "../theme/theme.ts";

/** One found group. The whole line opens it. */
export const GroupRow = (group: GroupSummary) => {
  const members = stringResource("group_members", formatCount(group.memberCount, rememberLocale()));
  Link({
    href: `/groups/${group.slug}`,
    modifier: Modifier.plainLink().quietRow(6).fillMaxWidth().css({ display: "block" }),
  }, () => {
    Row({ modifier: Modifier.fillMaxWidth(), verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(12) }, () => {
      Image({
        src: group.coverUrl, contentDescription: "", width: 60, height: 60, contentScale: "cover",
        modifier: Modifier.size(60).borderRadius(8).background(Colors.surfaceVariant).css({ "flex-shrink": "0" }),
      });
      Column({ modifier: Modifier.weight(1), verticalArrangement: Arrangement.spacedBy(2) }, () => {
        Text(group.name, { style: Type.strong });
        Text(`${stringResource(group.isPrivate ? "group_private" : "group_public")} · ${members}`, { style: Type.small, color: Colors.muted });
        if (group.membership === "member" || group.membership === "admin") Text(stringResource("group_joined"), { style: Type.small, color: Colors.muted });
      });
    });
  });
};
