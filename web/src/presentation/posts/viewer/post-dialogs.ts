import { Arrangement, Column, Modifier, key } from "compose-typescript";
import { Dialog } from "compose-typescript/ui";
import { BACKGROUND_TEXT_LIMIT, TEXT_LIMIT } from "../../../domain/posts/post-draft.ts";
import { stringResource as commonString } from "../../../resources/common/strings.ts";
import { stringResource } from "../../../resources/posts/dialogs/strings.ts";
import { DeletePost } from "../card/delete-post.ts";
import { ReportPost } from "../card/report-post.ts";
import { MessageDialog } from "../composer/message-dialog.ts";
import { ReactorsList } from "../reactions/reactors-list.ts";
import { DialogHeader } from "../shared/dialog-header.ts";
import type { LazyDialogProps } from "../shared/lazy-dialog.ts";
import { originalOf } from "../store/post-store.ts";
import type { PostOverlay, PostOverlays } from "../store/post-overlays.ts";

const TITLES = { edit: "edit_title", share: "share_title", report: "report_title", reactors: "reactors_title" } as const;

export interface PostDialogsProps extends LazyDialogProps {
  overlay: Exclude<PostOverlay, { kind: "media" }> | null;
  overlays: PostOverlays;
}
/** The dialogs of all cards on a screen, except for the viewer. */
export const PostDialogs = ({ overlay, overlays, onClose }: PostDialogsProps) => {
  const small = overlay?.kind === "delete" ? null : overlay;
  Dialog({
    open: small !== null, onDismissRequest: onClose, label: small ? stringResource(TITLES[small.kind]) : "",
    modifier: Modifier.padding(16),
  }, () => {
    if (small) key(small.kind, () => OverlayContent(small, overlays));
  });
  DeletePost(overlay?.kind === "delete" ? overlay.entry : null, overlays);
};

const OverlayContent = (overlay: Exclude<PostOverlay, { kind: "media" | "delete" }>, overlays: PostOverlays) => {
  const close = () => overlays.close();
  const { store } = overlays.services;
  if (overlay.kind === "reactors") {
    Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(12) }, () => {
      DialogHeader(stringResource("reactors_title"), close);
      ReactorsList(overlay.load);
    });
    return;
  }
  const { entry } = overlay;
  if (overlay.kind === "report") return ReportPost(entry, overlays);
  const post = entry.post.value;
  if (overlay.kind === "edit") {
    MessageDialog({
      title: stringResource("edit_title"), label: stringResource("edit_text"), submitLabel: commonString("save"),
      initial: { text: post.text, audience: post.audience },
      textRules: { required: Boolean(post.background) || (!post.media.length && !post.shared), limit: post.background ? BACKGROUND_TEXT_LIMIT : TEXT_LIMIT },
      showAudience: !post.group,
      onSubmit: (change) => store.update(entry, change), onClose: close,
    });
  } else {
    MessageDialog({
      title: stringResource("share_title"), label: stringResource("share_text"), submitLabel: stringResource("share_submit"),
      initial: { text: "", audience: "friends" }, textRules: { required: false, limit: TEXT_LIMIT }, showAudience: true,
      onSubmit: (message) => store.share(originalOf(post), message), onClose: close,
    });
  }
};
