import { Modifier, mutableStateOf, remember } from "compose-typescript";
import { AlertDialog, Colors, Text } from "compose-typescript/ui";
import { stringResource as commonString } from "../../../resources/common/strings.ts";
import { stringResource } from "../../../resources/posts/dialogs/strings.ts";
import { Type } from "../../theme/theme.ts";
import type { PostEntry } from "../store/post-entry.ts";
import type { PostOverlays } from "../store/post-overlays.ts";

/** Asks before deleting, and stays open with a message when it did not work. */
export const DeletePost = (entry: PostEntry | null, overlays: PostOverlays) => {
  const status = remember(entry, () => mutableStateOf<"asking" | "deleting" | "failed">("asking"));
  const remove = async () => {
    if (!entry) return;
    status.value = "deleting";
    try {
      await overlays.services.store.remove(entry);
      overlays.close();
    } catch {
      status.value = "failed";
    }
  };
  AlertDialog({
    open: entry !== null, onDismissRequest: () => overlays.close(), onConfirm: () => void remove(), pending: status.value === "deleting",
    title: stringResource("post_delete_title"), text: stringResource("post_delete_body"), destructive: true,
    confirmLabel: commonString("delete"), dismissLabel: commonString("cancel"),
  }, () => {
    if (status.value !== "failed") return;
    Text(commonString("action_failed"), { as: "p", style: Type.body, color: Colors.error, modifier: Modifier.attr("role", "alert") });
  });
};
