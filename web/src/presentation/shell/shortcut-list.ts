import { Alignment, Arrangement, Column, Element, Modifier, key } from "compose-typescript";
import { Colors, Dialog, Kbd, Text } from "compose-typescript/ui";
import { stringResource } from "../../resources/shell/menu/strings.ts";
import { Type } from "../theme/theme.ts";

/** In the order of the list. */
export const SHORTCUTS = [
  { key: "/", label: "key_search" }, { key: "H", label: "key_home" }, { key: "M", label: "key_messages" }, { key: "N", label: "key_notifications" }, { key: "?", label: "key_list" },
] as const;

/** Also part of the help pages. */
export const ShortcutTable = () => {
  Element("dl", { modifier: Modifier.fillMaxWidth().css({ display: "grid", "grid-template-columns": "auto 1fr", gap: "10px 16px", "align-items": Alignment.CenterVertically }) }, () => {
    for (const shortcut of SHORTCUTS) {
      key(shortcut.key, () => {
        Element("dt", {}, () => Kbd(shortcut.key));
        Text(stringResource(shortcut.label), { as: "dd", style: Type.body });
      });
    }
  });
};

export const ShortcutList = ({ open, onDismiss }: { open: boolean; onDismiss: () => void }) => {
  Dialog({ open, onDismissRequest: onDismiss, label: stringResource("shortcuts") }, () => Column({ verticalArrangement: Arrangement.spacedBy(16) }, () => {
    Text(stringResource("shortcuts"), { as: "h2", style: Type.section });
    ShortcutTable();
    Text(stringResource("shortcuts_off"), { as: "p", style: Type.small, color: Colors.muted });
  }));
};
