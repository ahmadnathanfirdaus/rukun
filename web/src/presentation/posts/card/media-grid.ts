import { Element, Grid, Modifier, derivedStateOf, key, mutableStateOf, remember, rememberId, type ModifierChain } from "compose-typescript";
import type { MediaItem } from "rukun-contract";
import { rememberIsAtLeast } from "../../shared/screen-width.ts";
import { VideoPost } from "../media/video-post.ts";
import { MediaViewer, PhotoPager } from "../parts.ts";
import { onSeen } from "../shared/on-seen.ts";
import type { PostEntry } from "../store/post-entry.ts";
import type { PostOverlays } from "../store/post-overlays.ts";
import { MediaTile, mediaName, type PostMedia } from "./media-tile.ts";

const MAX_TILES = 5;
const TALLEST = 0.8;

/** Six columns fit every layout: halves, thirds, and a full row. */
const tileShape = (count: number, index: number, item: MediaItem): ModifierChain => {
  if (count === 1) return Modifier.gridSpan(6).aspectRatio(Math.max(TALLEST, item.width / item.height || 1));
  if (count === 3 && index === 0) return Modifier.gridSpan(6).aspectRatio(2);
  if (count >= MAX_TILES && index >= 2) return Modifier.gridSpan(2).aspectRatio(1);
  return Modifier.gridSpan(3).aspectRatio(1);
};

/** The photos and videos of a post. A single video plays in place; everything else opens the viewer. */
export const MediaGrid = (entry: PostEntry, overlays: PostOverlays) => {
  const { media, author: { name: authorName } } = entry.content.value;
  if (media.length) Media(media, authorName, entry, overlays);
};

const Media = (media: MediaItem[], authorName: string, entry: PostEntry, overlays: PostOverlays) => {
  const [first] = media;
  if (media.length === 1 && first.kind === "video") {
    key(first.id, () => VideoPost(first, mediaName(first, authorName)));
    return;
  }
  const origin = rememberId();
  // The photos are away while the viewer shows them, and come back to wherever they were.
  const isAway = remember(overlays, () => derivedStateOf(() => {
    const overlay = overlays.current.value;
    return overlay?.kind === "media" && overlay.origin === origin;
  }));
  const shown = remember(entry, overlays, media, () => ({
    media, entry, overlays, origin, isAway, firstVideo: media.findIndex((item) => item.kind === "video"),
    expectViewer: () => {
      void MediaViewer.preload();
      overlays.expectViewer();
    },
  }));
  if (media.length > 1) Several(shown);
  else Tiles(shown);
};

/** Tiles on a phone are too small to see much, so there it is one photo after the other. */
const Several = (shown: PostMedia) => {
  const isSeen = remember(() => mutableStateOf(false));
  if (rememberIsAtLeast("md")) Tiles(shown);
  else if (isSeen.value) PhotoPager(shown);
  // Most posts are further down, and may never be reached.
  else Element("div", { modifier: Modifier.fillMaxWidth().then(onSeen(() => { isSeen.value = true; })) }, () => FirstPhoto(shown));
};

const Tiles = (shown: PostMedia) => {
  const { media } = shown;
  Grid({ columns: 6, gap: 3 }, () => {
    media.slice(0, MAX_TILES).forEach((item, i) => key(item.id, () => {
      MediaTile(shown, i, { modifier: tileShape(media.length, i, item), hidden: i === MAX_TILES - 1 ? media.length - MAX_TILES : 0 });
    }));
  });
};

/** Until the code for swiping is there: the first photo, in the same place. */
export const FirstPhoto = (shown: PostMedia) => {
  Element("div", { modifier: Modifier.fillMaxWidth() }, () => MediaTile(shown, 0, { modifier: Modifier.fillMaxWidth().aspectRatio(pagerRatio(shown.media)) }));
  Element("div", { modifier: Modifier.height(DOTS_HEIGHT) });
};

/** One height for all of them, or the text below would move with every photo. */
export const pagerRatio = ([first]: readonly MediaItem[]): number => Math.min(1.5, Math.max(TALLEST, first.width / first.height || 1));
export const DOTS_HEIGHT = 44;
