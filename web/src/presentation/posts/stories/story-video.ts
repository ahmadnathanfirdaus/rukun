import { DisposableEffect, LaunchedEffect, Modifier } from "compose-typescript";
import { rememberPageVisibility } from "compose-typescript/device";
import { VideoSurface, rememberPlayerState } from "compose-typescript/video";
import type { MediaItem } from "rukun-contract";
import type { StoryViewerViewModel } from "./story-viewer-view-model.ts";

const FRAME_MS = 50;

/** The video of a story. It is the clock of the story, and stops with the pause button, a held finger, or a hidden tab. */
export const StoryVideo = (vm: StoryViewerViewModel, video: MediaItem, name: string) => {
  const isMuted = vm.isMuted.value;
  const player = rememberPlayerState({ muted: isMuted });
  const { isVisible } = rememberPageVisibility();
  const plays = vm.isRunning && isVisible;

  VideoSurface({
    player, src: video.url, poster: video.posterUrl ?? undefined, contentDescription: name, preload: "auto",
    modifier: Modifier.position("absolute", { top: 0, left: 0 }),
  });

  DisposableEffect(isMuted, () => player.setMuted(isMuted));
  LaunchedEffect(plays, async ({ signal }) => {
    if (!plays) return player.pause();
    if ((await player.play()) || signal.aborted || player.error || player.isMuted) return;
    // Some browsers do not count the click that opened the viewer. Without sound they always play.
    vm.setMuted(true);
    player.setMuted(true);
    void player.play();
  });
  DisposableEffect(player, () => {
    const timer = setInterval(() => {
      if (player.element) vm.followVideo(player.element.currentTime * 1000, player.durationMs);
    }, FRAME_MS);
    return () => clearInterval(timer);
  });
  DisposableEffect(player.hasEnded, () => { if (player.hasEnded) vm.next(); });
  DisposableEffect(player.error, () => { if (player.error) vm.skipVideo(); });
};
