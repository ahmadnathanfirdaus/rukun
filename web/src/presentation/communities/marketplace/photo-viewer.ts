import { rememberLocale } from "compose-typescript";
import { ImageViewer } from "compose-typescript/ui/image";
import type { MediaItem } from "rukun-contract";
import { stringResource as commonString } from "../../../resources/common/strings.ts";
import { getString, stringResource } from "../../../resources/communities/marketplace/strings.ts";

export interface PhotoViewerProps {
  open: boolean;
  photos: MediaItem[];
  index: number;
  /** Name of a photo for screen readers. */
  nameOf: (index: number) => string;
  onIndexChange: (index: number) => void;
  onDismiss: () => void;
}
/** The photos of a listing over the whole screen, to zoom in on scratches. */
export const PhotoViewer = (p: PhotoViewerProps) => {
  const locale = rememberLocale();
  ImageViewer({
    open: p.open, index: p.index, onIndexChange: p.onIndexChange, onDismissRequest: p.onDismiss, thumbnails: true,
    items: p.photos.map(({ id, url, width, height }, index) => ({ id, src: url, width, height, contentDescription: p.nameOf(index) })),
    labels: {
      viewer: stringResource("listing_photos"), close: commonString("close"),
      previous: stringResource("listing_photo_previous"), next: stringResource("listing_photo_next"),
      position: (index, count) => getString(locale, "viewer_position", index, count),
      zoomIn: stringResource("viewer_zoom_in"), zoomOut: stringResource("viewer_zoom_out"),
      loading: stringResource("viewer_loading"), failed: stringResource("viewer_failed"),
    },
  });
};
