import { DisposableEffect, Icon, LocalRouter, Modifier, Row, SharedTransitionLayout, rememberLocale, sharedElement } from "compose-typescript";
import { IconButton, Text } from "compose-typescript/ui";
import { ImageViewer, type ViewerItem } from "compose-typescript/ui/image";
import type { MediaItem } from "rukun-contract";
import { stringResource as commonString } from "../../../resources/common/strings.ts";
import { stringResource } from "../../../resources/posts/strings.ts";
import { stringResource as viewerString } from "../../../resources/posts/viewer/strings.ts";
import { Icons } from "../../shared/icons.ts";
import { formatCount } from "../../shared/time.ts";
import { Type } from "../../theme/theme.ts";
import { mediaName } from "../card/media-grid.ts";
import { ReactionIcon } from "../reactions/reaction-icon.ts";
import { countText } from "../shared/count-text.ts";
import type { PostEntry } from "../store/post-entry.ts";
import type { LazyDialogProps } from "../shared/lazy-dialog.ts";
import { photoKey, type PostOverlay, type PostOverlays } from "../store/post-overlays.ts";
import { ViewerVideo } from "../parts.ts";

interface PostMedia extends ViewerItem {
  media: MediaItem;
}
const toItem = (media: MediaItem, authorName: string): PostMedia => ({
  id: media.id, src: media.url, contentDescription: mediaName(media, authorName), width: media.width, height: media.height,
  fileName: media.fileName ?? undefined, isCustom: media.kind === "video", thumbnailSrc: media.posterUrl ?? undefined, media,
});

/** The files are on our own address, so the browser can save them without holding a whole video in memory first. */
const download = ({ src, fileName }: ViewerItem) => {
  const link = document.createElement("a");
  link.href = src;
  link.download = fileName ?? "";
  link.click();
};

export interface MediaViewerProps extends LazyDialogProps {
  overlay: Extract<PostOverlay, { kind: "media" }> | null;
  overlays: PostOverlays;
}
/** Photos and videos of one post over the whole screen. A photo grows out of the post, and the one in view goes back into it. */
export const MediaViewer = (p: MediaViewerProps) => {
  SharedTransitionLayout((scope) => {
    // The posts are outside this layout, and only now is there something to animate with.
    DisposableEffect(p.overlays, scope, () => {
      p.overlays.photoTransition.value = { scope, modifier: sharedElement };
      return () => { p.overlays.photoTransition.value = null; };
    });
    Viewer(p);
  });
};

const Viewer = ({ overlay, overlays, onClose }: MediaViewerProps) => {
  const post = overlay?.entry.content.value;
  ImageViewer<PostMedia>({
    open: overlay !== null,
    items: post ? post.media.map((item) => toItem(item, post.author.name)) : [],
    index: overlay?.index ?? 0,
    onIndexChange: (index) => { if (overlay) overlays.open({ ...overlay, index }); },
    onDismissRequest: onClose,
    pictureModifier: ({ media }, isCurrent) => (isCurrent && overlay ? sharedElement({ key: photoKey(overlay.origin, media.id) }) : undefined),
    customItem: ({ media, contentDescription }, isCurrent) => ViewerVideo(media, contentDescription, isCurrent),
    actions: () => { if (overlay) ViewerActions(overlay.entry, overlays); },
    onDownload: download,
    labels: {
      viewer: post ? viewerString("photo_viewer", post.author.name) : "", close: commonString("close"),
      previous: viewerString("photo_previous"), next: viewerString("photo_next"),
      position: (index, count) => viewerString("photo_position", index, count),
      zoomIn: viewerString("photo_zoom_in"), zoomOut: viewerString("photo_zoom_out"),
      loading: commonString("loading"), failed: viewerString("media_problem_shown"), download: viewerString("photo_download"),
    },
  });
};

const pill = Modifier.heightIn({ min: 44 }).widthIn({ min: 44 }).padding({ horizontal: 8 }).borderRadius(999).color("#ffffff").background("rgb(0 0 0 / 0.55)")
  .css({ width: "auto", "flex-shrink": "0" }).hover((m) => m.background("rgb(70 70 70 / 0.85)"));

/** Reactions and comments belong to the post, not to a single photo. */
const ViewerActions = (entry: PostEntry, overlays: PostOverlays) => {
  const locale = rememberLocale();
  const router = LocalRouter.current;
  const { mine, total } = entry.reactions.value;
  const { commentCount } = entry.counts.value;
  const openComments = () => {
    overlays.close();
    const address = router.href(`/posts/${entry.id}`);
    if (location.pathname !== address) router.navigate(address);
  };
  IconButton({
    contentDescription: mine ? stringResource("reaction_mine", stringResource(`reaction_${mine}`)) : stringResource("reaction_like"),
    onClick: () => overlays.services.store.react(entry, mine ? null : "like"), modifier: pill.attr("aria-pressed", String(mine !== null)),
  }, () => Count(total, locale, () => (mine ? ReactionIcon(mine, { size: 20 }) : Icon(Icons.like))));
  IconButton({
    contentDescription: commentCount ? countText("comment_count", commentCount, locale) : stringResource("comment_action"),
    onClick: openComments, modifier: pill,
  }, () => Count(commentCount, locale, () => Icon(Icons.comment)));
};

const Count = (count: number, locale: string, icon: () => void) => {
  Row({ modifier: Modifier.css({ "align-items": "center", gap: "6px" }) }, () => {
    icon();
    // On a phone the top bar has no room for numbers.
    if (count) Text(formatCount(count, locale), { style: Type.strong, modifier: Modifier.css({ display: "none" }).sm((m) => m.css({ display: "inline" })) });
  });
};
