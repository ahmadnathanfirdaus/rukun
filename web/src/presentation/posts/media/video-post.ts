import { Box, Modifier, mutableStateOf, remember } from "compose-typescript";
import type { MediaItem } from "rukun-contract";
import { ratioOf } from "../../../domain/posts/media.ts";
import { FeedPlayer } from "../parts.ts";
import { onSeen } from "../shared/on-seen.ts";
import { mayAutoplay } from "./autoplay.ts";
import { PlayMark } from "./play-mark.ts";
import { VideoBadge, VideoStill } from "./video-tile.ts";

const TALLEST = 0.8;

/**
 * A video in the feed. Until it is on the screen there is only its picture, and the player is downloaded for the first
 * one that is seen. It plays without sound while in view, and with sound after a click.
 */
export const VideoPost = (item: MediaItem, name: string) => {
  const start = remember(() => mutableStateOf<"quiet" | "loud" | null>(null));
  Box({
    modifier: Modifier.fillMaxWidth().position("relative").aspectRatio(Math.max(TALLEST, ratioOf(item))).background("#000000").css({ "max-height": "70vh", overflow: "hidden" })
      .then(onSeen(() => { if (mayAutoplay()) start.value ??= "quiet"; })),
  }, () => {
    VideoStill(item, "contain");
    if (start.value) return FeedPlayer(item, name, start.value === "loud");
    VideoBadge(item.durationMs);
    PlayMark(() => { start.value = "loud"; }, name, () => void FeedPlayer.preload());
  });
};
