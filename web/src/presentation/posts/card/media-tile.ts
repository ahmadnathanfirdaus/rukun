import { Box, Element, Image, Modifier, type ModifierChain, type State } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import type { MediaItem } from "rukun-contract";
import { stringResource } from "../../../resources/posts/strings.ts";
import { onIntent } from "../../shared/on-demand.ts";
import { VideoBadge, VideoTile } from "../media/video-tile.ts";
import { bareButton } from "../shared/look.ts";
import type { PostEntry } from "../store/post-entry.ts";
import { photoKey, type PostOverlays } from "../store/post-overlays.ts";

/** What all photos of one post share. */
export interface PostMedia {
  media: readonly MediaItem[];
  entry: PostEntry;
  overlays: PostOverlays;
  /** The place the viewer opens from, and gives the photo back to. */
  origin: string;
  /** The viewer shows them right now. */
  isAway: State<boolean>;
  /** One moving picture per post is enough, also for the battery. */
  firstVideo: number;
  /** Somebody is about to open one. */
  expectViewer: () => void;
}

export const mediaName = (item: MediaItem, authorName: string): string =>
  item.alt || stringResource(item.kind === "video" ? "video_unnamed" : "photo_unnamed", authorName);

const button = bareButton.width("100%").background(Colors.surfaceVariant).focus((m) => m.css({ "outline-offset": "-3px" }));

/** One photo or video of a post, which opens the viewer. `hidden` is how many more there are after it. */
export const MediaTile = (shown: PostMedia, index: number, p: { modifier: ModifierChain; hidden?: number }) => {
  const { media, entry, overlays, origin } = shown;
  const item = media[index]!;
  const isVideo = item.kind === "video";
  Element("button", {
    modifier: button.then(p.modifier).then(onIntent(shown.expectViewer)),
    attrs: {
      type: "button",
      "aria-label": item.alt ? stringResource(isVideo ? "video_open_named" : "photo_open_named", item.alt)
        : stringResource(isVideo ? "video_open" : "photo_open", index + 1, media.length),
    },
    on: { click: () => overlays.open({ kind: "media", entry, index, origin }) },
  }, () => {
    if (item.kind === "image") Photo(item, photoKey(origin, item.id), shown.isAway, overlays);
    Cover(item, p.hidden ?? 0, index === shown.firstVideo);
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

const Cover = (item: MediaItem, hidden: number, plays: boolean) => {
  if (item.kind === "video") {
    VideoTile(item, plays && hidden <= 0);
    VideoBadge(item.durationMs);
  }
  if (hidden <= 0) return;
  Box({
    modifier: fill.background("rgb(0 0 0 / 0.5)").color("#ffffff").css({ "place-content": "center" }),
  }, () => Text(`+${hidden}`, { fontSize: "2rem", fontWeight: 600 }));
};
