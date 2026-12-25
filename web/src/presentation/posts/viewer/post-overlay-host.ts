import { CompositionLocalProvider, DisposableEffect, LocalSharedTransitionScope, type Content } from "compose-typescript";
import { MediaViewer, PostDialogs } from "../parts.ts";
import type { PostOverlays } from "../store/post-overlays.ts";

/** Around the posts of a screen: gives them one place for their dialogs, which keeps every card light. */
export const PostOverlayHost = (overlays: PostOverlays, content: Content) => {
  CompositionLocalProvider([LocalSharedTransitionScope.provides(overlays.photoTransition.value?.scope ?? null)], content);
  OpenOverlay(overlays);
  // The overlays are kept for coming back, but nobody expects a dialog to be open then.
  DisposableEffect(overlays, () => () => overlays.close());
};

const OpenOverlay = (overlays: PostOverlays) => {
  const overlay = overlays.current.value;
  const media = overlay?.kind === "media" ? overlay : null;
  const dialog = overlay && overlay.kind !== "media" ? overlay : null;
  const onClose = () => overlays.close();
  PostDialogs({ open: dialog !== null, overlay: dialog, overlays, onClose });
  MediaViewer({ open: media !== null, isExpected: overlays.expectsViewer.value, overlay: media, overlays, onClose });
};
