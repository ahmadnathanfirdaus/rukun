import { Box, Icon, Modifier, keepFocusInside, mutableStateOf, remember, type ModifierChain } from "compose-typescript";
import { AlertDialog, DropdownMenu, DropdownMenuItem, Text } from "compose-typescript/ui";
import type { GroupSummary } from "rukun-contract";
import { stringResource as commonString } from "../../../resources/common/strings.ts";
import { stringResource } from "../../../resources/communities/groups/strings.ts";
import { ActionButton } from "../../shared/buttons.ts";
import { Icons } from "../../shared/icons.ts";

export interface MembershipActions {
  onJoin: () => void;
  onLeave: () => void;
}

/** Joins a group, or shows the current membership with a menu to end it. */
export const MembershipButton = (group: GroupSummary, p: MembershipActions & { modifier?: ModifierChain }) => {
  // One button takes the place of the other.
  Box({ modifier: Modifier.then(p.modifier).then(keepFocusInside()) }, () => {
    if (group.membership !== "none") return MembershipMenu(group, p);
    ActionButton({
      label: stringResource(group.isPrivate ? "group_ask" : "group_join"),
      icon: Icons.plus, tone: "soft", onClick: p.onJoin, modifier: Modifier.fillMaxWidth(),
    });
  });
};

const MembershipMenu = (group: GroupSummary, p: MembershipActions) => {
  const open = remember(() => mutableStateOf(false));
  const leaving = remember(() => mutableStateOf(false));
  const requested = group.membership === "requested";
  const status = requested ? "group_requested" : group.membership === "admin" ? "group_admin" : "group_joined";

  Box({ modifier: Modifier.position("relative").fillMaxWidth() }, () => {
    ActionButton({
      label: stringResource(status),
      icon: requested ? Icons.lock : Icons.check,
      onClick: () => { open.value = !open.value; },
      modifier: Modifier.fillMaxWidth().attr("aria-haspopup", "menu").attr("aria-expanded", String(open.value)),
    });
    DropdownMenu({ expanded: open.value, onDismissRequest: () => { open.value = false; }, label: stringResource("group_menu", group.name) }, () => {
      DropdownMenuItem({
        onClick: () => {
          open.value = false;
          if (requested) p.onLeave();
          else leaving.value = true;
        },
      }, () => {
        Icon(requested ? Icons.close : Icons.logout, { size: 18 });
        Text(stringResource(requested ? "group_cancel_request" : "group_leave"));
      });
    });
  });
  AlertDialog({
    open: leaving.value, destructive: true,
    title: stringResource("group_leave_title", group.name),
    text: stringResource(group.isPrivate ? "group_leave_private_body" : "group_leave_body"),
    confirmLabel: stringResource("group_leave"), dismissLabel: commonString("cancel"),
    onDismissRequest: () => { leaving.value = false; },
    onConfirm: () => {
      leaving.value = false;
      p.onLeave();
    },
  });
};
