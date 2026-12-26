import { Icon } from "compose-typescript";
import { DropdownMenu, DropdownMenuItem, Text } from "compose-typescript/ui";
import type { PostMenuSheetProps } from "./post-menu-sheet.ts";
import { rememberPostActions } from "./post-actions.ts";

/** Below its button, where there is room for it. */
export const PostDropdown = ({ open, onClose, label, entry, overlays }: PostMenuSheetProps) => {
  DropdownMenu({ expanded: open, onDismissRequest: onClose, label, align: "end" }, () => {
    for (const { icon, label: text, onClick } of rememberPostActions(entry, overlays, onClose)) {
      DropdownMenuItem({ onClick, leadingIcon: () => Icon(icon) }, () => Text(text));
    }
  });
};
