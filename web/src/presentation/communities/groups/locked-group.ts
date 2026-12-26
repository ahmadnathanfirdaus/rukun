import { Alignment, Arrangement, Column, Icon, Modifier } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import type { Group } from "rukun-contract";
import { stringResource } from "../../../resources/communities/groups/strings.ts";
import { Card } from "../../shared/card.ts";
import { Icons } from "../../shared/icons.ts";
import { Type } from "../../theme/theme.ts";
import { narrowCard } from "../bands.ts";
import { MembershipButton, type MembershipActions } from "./membership-button.ts";

/** Shown instead of the discussion and the members when the viewer may not read them. */
export const LockedGroup = (group: Group, actions: MembershipActions) => {
  Card(() => {
    Column({
      modifier: Modifier.fillMaxWidth().padding({ vertical: 24 }).css({ "text-align": "center" }),
      horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(10),
    }, () => {
      Icon(Icons.lock, { size: 44, strokeWidth: 1.25, modifier: Modifier.color(Colors.muted) });
      Text(stringResource("group_locked_title"), { as: "h2", style: Type.title });
      Text(stringResource(group.membership === "requested" ? "group_locked_requested" : "group_locked_body"), {
        as: "p", style: Type.body, color: Colors.muted, modifier: Modifier.widthIn({ max: 440 }),
      });
      if (group.membership === "none") MembershipButton(group, actions);
    });
  }, narrowCard);
};
