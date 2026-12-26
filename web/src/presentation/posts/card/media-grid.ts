import { Box, Element, Grid, Image, Modifier, derivedStateOf, key, remember, rememberId, type ModifierChain, type State } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import type { MediaItem } from "rukun-contract";
import { stringResource } from "../../../resources/posts/strings.ts";
import { VideoPost } from "../media/video-post.ts";
import { VideoBadge, VideoTile } from "../media/video-tile.ts";
import { MediaViewer } from "../parts.ts";
import { bareButton } from "../shared/look.ts";
import { onIntent } from "../../shared/on-demand.ts";
import type { PostEntry } from "../store/post-entry.ts";
import { photoKey, type PostOverlays } from "../store/post-overlays.ts";

const MAX_TILES = 5;
const TALLEST = 0.8;

/** Six columns fit every layout: halves, thirds, and a full row. */
const tileShape = (count: number, index: number, item: MediaItem): ModifierChain => {
  if (count === 1) return Modifier.gridSpan(6).aspectRatio(Math.max(TALLEST, item.width / item.height || 1));
  if (count === 3 && index === 0) return Modifier.gridSpan(6).aspectRatio(2);
  if (count >= MAX_TILES && index >= 2) return Modifier.gridSpan(2).aspectRatio(1);
  return Modifier.gridSpan(3).aspectRatio(1);
};

export const mediaName = (item: MediaItem, authorName: string): string =>
  item.alt || stringResource(item.kind === "video" ? "video_unnamed" : "photo_unnamed", authorName);

/** The photos and videos of a post. A single video plays in place; everything else opens the viewer. */
export const MediaGrid = (entry: PostEntry, overlays: PostOverlays) => {
  const { media, author: { name: authorName } } = entry.content.value;
  if (media.length) MediaTiles(media, authorName, entry, overlays);
};

const MediaTiles = (media: MediaItem[], authorName: string, entry: PostEntry, overlays: PostOverlays) => {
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
  const expect = () => {
    void MediaViewer.preload();
    overlays.expectViewer();
  };
  const firstVideo = media.findIndex((item) => item.kind === "video");
  Grid({ columns: 6, gap: 3 }, () => {
    media.slice(0, MAX_TILES).forEach((item, i) => key(item.id, () => {
      const isVideo = item.kind === "video";
      Element("button", {
        modifier: bareButton.width("100%").background(Colors.surfaceVariant).focus((m) => m.css({ "outline-offset": "-3px" }))
          .then(tileShape(media.length, i, item)).then(onIntent(expect)),
        attrs: {
          type: "button",
          "aria-label": item.alt ? stringResource(isVideo ? "video_open_named" : "photo_open_named", item.alt)
            : stringResource(isVideo ? "video_open" : "photo_open", i + 1, media.length),
        },
        on: { click: () => overlays.open({ kind: "media", entry, index: i, origin }) },
      }, () => {
        if (item.kind === "image") Photo(item, photoKey(origin, item.id), isAway, overlays);
        Tile(item, i === MAX_TILES - 1 ? media.length - MAX_TILES : 0, i === firstVideo);
      });
    }));
  });
};

const fill = Modifier.position("absolute", { top: 0, left: 0 }).fillMaxSize();

const Photo = (item: MediaItem, sharedKey: string, isAway: State<boolean>, overlays: PostOverlays) => {
  const transition = overlays.photoTransition.value;
  Image({
    src: item.url, contentDescription: "", width: item.width, height: item.height,
    modifier: fill.css({ "object-fit": "cover" }).then(transition?.modifier({ key: sharedKey, visible: !isAway.value })),
  });
};

/** What a video shows, and how many more there are after the last tile. */
const Tile = (item: MediaItem, hidden: number, plays: boolean) => {
  // One moving picture per post is enough, also for the battery.
  if (item.kind === "video") {
    VideoTile(item, plays && hidden <= 0);
    VideoBadge(item.durationMs);
  }
  if (hidden <= 0) return;
  Box({
    modifier: fill.background("rgb(0 0 0 / 0.5)").color("#ffffff").css({ "place-content": "center" }),
  }, () => Text(`+${hidden}`, { fontSize: "2rem", fontWeight: 600 }));
};
