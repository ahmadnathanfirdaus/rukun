import { Announcement, Column, Icon, Modifier, key, mutableStateOf, remember, rememberLocale } from "compose-typescript";
import { AlertDialog, Colors, ListItem, SkeletonText, Text } from "compose-typescript/ui";
import type { Passkey } from "rukun-contract";
import { stringResource } from "../../resources/people/settings/strings.ts";
import { ActionButton } from "../shared/buttons.ts";
import { Icons } from "../shared/icons.ts";
import { ErrorNotice } from "../shared/states.ts";
import { formatDateTime } from "../shared/time.ts";
import { Type } from "../theme/theme.ts";
import type { PasskeysViewModel } from "./passkeys-view-model.ts";

/** The passkeys of whoever is signed in, and a way to make one on this device. */
export const PasskeySettings = (vm: PasskeysViewModel) => {
  const removing = remember(() => mutableStateOf<Passkey | null>(null));
  const all = vm.all.value;
  const notice = vm.notice.value;
  Text(stringResource("passkeys_body"), { as: "p", style: Type.body, color: Colors.muted });
  if (all.status === "success") {
    if (all.data.length) {
      Column({ as: "ul", modifier: Modifier.fillMaxWidth() }, () => {
        for (const passkey of all.data) key(passkey.id, () => PasskeyRow(passkey, () => { removing.value = passkey; }));
      });
    }
  } else if (all.status === "error") ErrorNotice(vm.refresh);
  else SkeletonText({ lines: 2 });

  const isGood = notice === "added";
  // Good news is only heard in a part that was there before.
  Announcement(isGood ? stringResource("passkey_added") : "");
  if (notice) {
    Text(stringResource(`passkey_${notice}`), { as: "p", style: Type.body, color: isGood ? Colors.success : Colors.error, modifier: isGood ? undefined : Modifier.attr("role", "alert") });
  }
  ActionButton({ label: stringResource("passkey_add"), icon: Icons.lock, loading: vm.isAdding.value, onClick: () => vm.add() });

  AlertDialog({
    open: removing.value !== null, title: stringResource("passkey_remove_question"), text: stringResource("passkey_remove_body"), destructive: true,
    confirmLabel: stringResource("passkey_remove"), dismissLabel: stringResource("passkey_keep"), onDismissRequest: () => { removing.value = null; },
    onConfirm: () => {
      if (removing.value) vm.remove(removing.value.id);
      removing.value = null;
    },
  });
};

/** The padding of a row lies over that of the card, so its icon lines up with the title. */
const flush = Modifier.margin({ horizontal: -16 }).width("calc(100% + 32px)");

const PasskeyRow = ({ createdAt, lastUsedAt }: Passkey, onRemove: () => void) => {
  const locale = rememberLocale();
  const made = stringResource("passkey_made", formatDateTime(createdAt, locale));
  ListItem({
    as: "li", modifier: flush, leading: () => Icon(Icons.lock, { size: 24, modifier: Modifier.color(Colors.muted) }),
    supporting: lastUsedAt ? stringResource("passkey_used", formatDateTime(lastUsedAt, locale)) : stringResource("passkey_unused"),
    trailing: () => ActionButton({ label: stringResource("passkey_remove"), modifier: Modifier.attr("aria-label", stringResource("action_for", stringResource("passkey_remove"), made)), onClick: onRemove }),
  }, () => Text(made, { style: Type.strong }));
};
