import { Box, Icon, Modifier, mutableStateOf, remember } from "compose-typescript";
import { IconToggleButton } from "compose-typescript/ui";
import { stringResource } from "../../../resources/posts/strings.ts";
import { RoundButton } from "../../shared/buttons.ts";
import { Icons } from "../../shared/icons.ts";
import { onIntent } from "../../shared/on-demand.ts";
import { isAtLeast } from "../../shared/screen-width.ts";
import { PostDialogs, PostDropdown, PostMenuSheet } from "../parts.ts";
import type { PostEntry } from "../store/post-entry.ts";
import type { PostOverlays } from "../store/post-overlays.ts";

const menuIntent = onIntent(() => {
  void PostDialogs.preload();
  void (isAtLeast("md") ? PostDropdown : PostMenuSheet).preload();
});
const filled = Modifier.css({ fill: "currentColor" });

/** Right on the card, because people save far more often than they open the menu. */
export const SaveButton = (entry: PostEntry, overlays: PostOverlays) => {
  const isSaved = entry.isSaved.value;
  IconToggleButton({
    contentDescription: stringResource("post_save_named", entry.content.value.author.name), size: 36, checked: isSaved,
    onCheckedChange: (checked) => overlays.services.store.setSaved(entry, checked),
  }, () => Icon(Icons.bookmark, { modifier: isSaved ? filled : undefined }));
};

/** A menu below the button, or a sheet at the bottom of a phone, where the thumb is. */
export const PostMenu = (entry: PostEntry, overlays: PostOverlays) => {
  const opened = remember(() => mutableStateOf<"menu" | "sheet" | null>(null));
  const label = stringResource("post_menu", entry.content.value.author.name);
  const close = () => { opened.value = null; };

  Box({ modifier: Modifier.position("relative") }, () => {
    RoundButton({
      label, icon: Icons.more, size: 36, onClick: () => { opened.value = opened.value ? null : isAtLeast("md") ? "menu" : "sheet"; },
      modifier: Modifier.background("transparent").attr("aria-haspopup", "menu").attr("aria-expanded", String(opened.value !== null)).then(menuIntent),
    });
    PostDropdown({ open: opened.value === "menu", onClose: close, label, entry, overlays });
  });
  PostMenuSheet({ open: opened.value === "sheet", onClose: close, label, entry, overlays });
};
