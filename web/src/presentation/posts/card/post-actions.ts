import { LocalRouter } from "compose-typescript";
import { stringResource } from "../../../resources/posts/strings.ts";
import { Icons } from "../../shared/icons.ts";
import type { PostEntry } from "../store/post-entry.ts";
import type { PostOverlays } from "../store/post-overlays.ts";

export interface PostAction {
  icon: string | string[];
  label: string;
  onClick: () => void;
}

/** Everything that can be done with a post. Saving is on the card too, where it is only an icon. */
export const rememberPostActions = (entry: PostEntry, overlays: PostOverlays, close: () => void): PostAction[] => {
  const post = entry.content.value;
  const router = LocalRouter.current;
  const { store, notify } = overlays.services;
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(new URL(router.href(`/posts/${post.id}`), location.origin).href);
      notify("link_copied");
    } catch {
      notify("action_failed");
    }
  };
  const choose = (action: () => void) => () => {
    close();
    action();
  };
  const isSaved = entry.isSaved.value;
  return [
    { icon: Icons.bookmark, label: stringResource(isSaved ? "post_unsave" : "post_save"), onClick: choose(() => store.setSaved(entry, !isSaved)) },
    { icon: Icons.copy, label: stringResource("post_copy_link"), onClick: choose(() => void copyLink()) },
    ...(post.isMine ? [{ icon: Icons.edit, label: stringResource("post_edit"), onClick: choose(() => overlays.open({ kind: "edit", entry })) }] : []),
    ...(post.canDelete ? [{ icon: Icons.trash, label: stringResource("post_delete"), onClick: choose(() => overlays.open({ kind: "delete", entry })) }] : []),
    // Groups have people who look at reports. They can delete a post, and need no report for that.
    ...(post.group && !post.canDelete ? [{ icon: Icons.flag, label: stringResource("post_report"), onClick: choose(() => overlays.open({ kind: "report", entry })) }] : []),
  ];
};
