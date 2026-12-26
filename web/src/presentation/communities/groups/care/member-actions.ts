import { Box, Icon, Modifier, mutableStateOf, remember } from "compose-typescript";
import { DropdownMenu, DropdownMenuItem, HorizontalDivider, Text } from "compose-typescript/ui";
import type { ManagedMember } from "rukun-contract";
import { stringResource } from "../../../../resources/communities/group-care/strings.ts";
import { openChatWith } from "../../../messages/seams.ts";
import { RoundButton } from "../../../shared/buttons.ts";
import { Icons } from "../../../shared/icons.ts";
import type { GroupCareViewModel } from "./group-care-view-model.ts";

/** What an admin can do about one member. */
export const MemberActions = (vm: GroupCareViewModel, { person, isAdmin }: ManagedMember, onRemove: () => void) => {
  const isOpen = remember(() => mutableStateOf(false));
  const close = () => { isOpen.value = false; };
  const pick = (action: () => void) => () => {
    close();
    action();
  };
  const label = stringResource("actions_for", person.name);
  Box({ modifier: Modifier.position("relative").width("fit-content") }, () => {
    RoundButton({
      label, icon: Icons.more, size: 36, onClick: () => { isOpen.value = !isOpen.value; },
      modifier: Modifier.attr("aria-haspopup", "menu").attr("aria-expanded", String(isOpen.value)),
    });
    DropdownMenu({ expanded: isOpen.value, onDismissRequest: close, label, align: "end" }, () => {
      DropdownMenuItem({ onClick: pick(() => openChatWith(person.id)), leadingIcon: () => Icon(Icons.chat) }, () => Text(stringResource("message")));
      DropdownMenuItem({ onClick: pick(() => vm.setAdmin([person.id], !isAdmin)), leadingIcon: () => Icon(Icons.shield) }, () => Text(stringResource(isAdmin ? "end_admin" : "make_admin")));
      HorizontalDivider({ modifier: Modifier.margin({ vertical: 6 }) });
      DropdownMenuItem({ onClick: pick(onRemove), leadingIcon: () => Icon(Icons.logout) }, () => Text(stringResource("take_out")));
    });
  });
};
