import { Alignment, Arrangement, Column, Icon, Modifier, Row, rememberLocale } from "compose-typescript";
import { Colors, LinkButton, Text } from "compose-typescript/ui";
import type { Group } from "rukun-contract";
import { stringResource } from "../../../resources/communities/groups/strings.ts";
import { Icons } from "../../shared/icons.ts";
import { Type } from "../../theme/theme.ts";
import { headerBand } from "../bands.ts";
import { PageCover } from "../page-cover.ts";
import { groupFacts } from "./group-texts.ts";
import { MembershipButton, type MembershipActions } from "./membership-button.ts";

export const GroupHeader = (group: Group, actions: MembershipActions) => {
  const locale = rememberLocale();
  PageCover(group.coverUrl);
  Row({
    as: "header", wrap: true, modifier: headerBand.css({ "padding-block": "16px" }),
    horizontalArrangement: Arrangement.spacedBy(16, Arrangement.SpaceBetween), verticalAlignment: Alignment.CenterVertically,
  }, () => {
    Column({ modifier: Modifier.css({ flex: "1 1 260px", "min-width": "0" }), verticalArrangement: Arrangement.spacedBy(4) }, () => {
      Text(group.name, { as: "h1", style: Type.page });
      Row({ modifier: Modifier.color(Colors.muted), verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(6) }, () => {
        Icon(group.isPrivate ? Icons.lock : Icons.globe, { size: 16 });
        Text(groupFacts(group, locale), { style: Type.body });
      });
    });
    // At least as wide as its menu, so the menu never sticks out of a narrow screen.
    Row({ wrap: true, modifier: Modifier.css({ flex: "1 1 210px" }).sm((m) => m.css({ flex: "0 0 auto" })), horizontalArrangement: Arrangement.spacedBy(8) }, () => {
      if (group.membership === "admin") {
        LinkButton({ href: `/groups/${group.slug}/manage`, size: "small", leadingIcon: () => Icon(Icons.shield, { size: 18 }), modifier: Modifier.css({ flex: "1 1 auto" }) }, () => Text(stringResource("group_manage")));
      }
      MembershipButton(group, { ...actions, modifier: Modifier.css({ flex: "1 1 210px" }) });
    });
  });
};
