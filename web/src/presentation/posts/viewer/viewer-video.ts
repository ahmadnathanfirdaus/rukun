import { DisposableEffect, Modifier } from "compose-typescript";
import { rememberPlayerState } from "compose-typescript/video";
import { VideoPlayer } from "compose-typescript/ui/video";
import type { MediaItem } from "rukun-contract";
import { ratioOf } from "../../../domain/posts/media.ts";
import { rememberPlayerLabels } from "../media/player-labels.ts";
import { startLoud } from "../media/start-loud.ts";
import { viewerVideoWidth } from "./viewer-size.ts";

/** Plays with sound as soon as it is the one in view: opening the viewer or going to the next one was a click. */
export const ViewerVideo = (item: MediaItem, name: string, isCurrent: boolean) => {
  const player = rememberPlayerState();
  const ratio = ratioOf(item);
  VideoPlayer({
    player, src: item.url, poster: item.posterUrl ?? undefined, contentDescription: name, durationMs: item.durationMs, aspectRatio: ratio,
    preload: isCurrent ? "auto" : "none", labels: rememberPlayerLabels(),
    modifier: Modifier.width(viewerVideoWidth(ratio)),
  });
  DisposableEffect(isCurrent, () => {
    if (isCurrent) void startLoud(player);
    else player.pause();
  });
};
