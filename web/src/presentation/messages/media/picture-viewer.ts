import { DisposableEffect, rememberLocale } from "compose-typescript";
import { ImageViewer, type ImageViewerLabels, type ViewerItem } from "compose-typescript/ui/image";
import { stringResource as commonString } from "../../../resources/common/strings.ts";
import { getString, stringResource } from "../../../resources/messages/strings.ts";
import type { OpenedMediaProps } from "./opened-media.ts";

const rememberViewerLabels = (): ImageViewerLabels => {
  const locale = rememberLocale();
  return {
    viewer: stringResource("viewer"), close: commonString("close"), previous: stringResource("viewer_previous"), next: stringResource("viewer_next"),
    position: (index, count) => getString(locale, "viewer_position", index, count), zoomIn: stringResource("viewer_zoom_in"),
    zoomOut: stringResource("viewer_zoom_out"), loading: commonString("loading"), failed: stringResource("viewer_failed"), download: stringResource("viewer_download"),
  };
};

/** All pictures of the conversation, starting with the one that was clicked. */
export const PictureViewer = ({ thread, opened, nameOf }: OpenedMediaProps) => {
  const pictures = thread.log.value.filter((m) => m.media?.kind === "image");
  const index = pictures.findIndex((m) => m.key === opened.value);
  const isAtStart = index >= 0 && index < 2;
  const { items } = thread.pager;
  // Looking back through the pictures also loads older messages, until there is another one to go to.
  DisposableEffect(isAtStart, items.length, () => {
    if (isAtStart) thread.pager.loadMore();
  });
  const viewed: ViewerItem[] = pictures.map(({ key, media, text, senderId }) => ({
    id: key, src: media!.url, contentDescription: stringResource("photo_of", nameOf(senderId)), caption: text || undefined,
    width: media!.width || undefined, height: media!.height || undefined,
  }));
  ImageViewer({
    open: index >= 0, items: viewed, index: Math.max(0, index), labels: rememberViewerLabels(),
    onIndexChange: (to) => { opened.value = pictures[to]?.key ?? null; }, onDismissRequest: () => { opened.value = null; },
  });
};
