import { Box, Modifier } from "compose-typescript";
import type { MediaItem } from "rukun-contract";
import { ratioOf } from "../../../domain/posts/media.ts";
import { PlayMark } from "../media/play-mark.ts";
import { VideoStill } from "../media/video-tile.ts";
import { viewerVideoWidth } from "./viewer-size.ts";

/** The picture of a video in the viewer, as large as its player will be. */
export const VideoPlaceholder = (item: MediaItem) => {
  const ratio = ratioOf(item);
  Box({ modifier: Modifier.width(viewerVideoWidth(ratio)).aspectRatio(ratio).position("relative") }, () => {
    VideoStill(item, "contain");
    PlayMark();
  });
};
