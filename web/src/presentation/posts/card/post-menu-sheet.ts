import { Icon, Modifier, key } from "compose-typescript";
import { ListItem, ModalBottomSheet, Text } from "compose-typescript/ui";
import type { LazyDialogProps } from "../shared/lazy-dialog.ts";
import type { PostEntry } from "../store/post-entry.ts";
import type { PostOverlays } from "../store/post-overlays.ts";
import { rememberPostActions } from "./post-actions.ts";

export interface PostMenuSheetProps extends LazyDialogProps {
  label: string;
  entry: PostEntry;
  overlays: PostOverlays;
}
export const PostMenuSheet = ({ open, onClose, label, entry, overlays }: PostMenuSheetProps) => {
  ModalBottomSheet({ open, onDismissRequest: onClose, label, modifier: Modifier.padding({ horizontal: 8, bottom: 16 }) }, () => {
    for (const { icon, label: text, onClick } of rememberPostActions(entry, overlays, onClose)) {
      key(text, () => ListItem({ leading: () => Icon(icon, { size: 22 }), onClick }, () => Text(text)));
    }
  });
};
