import { Box, Icon, LocalRouter, Modifier, mutableStateOf, remember } from "compose-typescript";
import { DropdownMenu, DropdownMenuItem, Text } from "compose-typescript/ui";
import { stringResource } from "../../../resources/posts/strings.ts";
import { RoundButton } from "../../shared/buttons.ts";
import { Icons } from "../../shared/icons.ts";
import { PostDialogs } from "../parts.ts";
import { preloadOnIntent } from "../../shared/on-demand.ts";
import type { PostEntry } from "../store/post-entry.ts";
import type { PostOverlays } from "../store/post-overlays.ts";

const dialogIntent = preloadOnIntent(PostDialogs);

export const PostMenu = (entry: PostEntry, overlays: PostOverlays) => {
  const expanded = remember(() => mutableStateOf(false));
  const label = stringResource("post_menu", entry.content.value.author.name);
  const close = () => { expanded.value = false; };

  Box({ modifier: Modifier.position("relative") }, () => {
    RoundButton({
      label, icon: Icons.more, size: 36, onClick: () => { expanded.value = !expanded.value; },
      modifier: Modifier.background("transparent").attr("aria-haspopup", "menu").attr("aria-expanded", String(expanded.value)).then(dialogIntent),
    });
    DropdownMenu({ expanded: expanded.value, onDismissRequest: close, label, align: "end" }, () => MenuItems(entry, overlays, close));
  });
};

/** On its own, so a closed menu does not follow the post. */
const MenuItems = (entry: PostEntry, overlays: PostOverlays, close: () => void) => {
  const post = entry.content.value;
  const isSaved = entry.isSaved.value;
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

  MenuItem(Icons.bookmark, stringResource(isSaved ? "post_unsave" : "post_save"), choose(() => store.setSaved(entry, !isSaved)));
  MenuItem(Icons.share, stringResource("post_copy_link"), choose(() => void copyLink()));
  if (post.isMine) MenuItem(Icons.edit, stringResource("post_edit"), choose(() => overlays.open({ kind: "edit", entry })));
  if (post.canDelete) MenuItem(Icons.trash, stringResource("post_delete"), choose(() => overlays.open({ kind: "delete", entry })));
};

const MenuItem = (icon: string | string[], label: string, onClick: () => void) => {
  DropdownMenuItem({ onClick }, () => {
    Icon(icon);
    Text(label);
  });
};
