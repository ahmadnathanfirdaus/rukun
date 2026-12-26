import { Box, DisposableEffect, Element, Icon, Modifier, rememberElementRef, type ElementRef } from "compose-typescript";
import { Text } from "compose-typescript/ui";
import { AutoplayWhenVisible, VideoSurface, formatMediaTime, rememberPlayerState, type PlayerState } from "compose-typescript/video";
import { VideoPlayer } from "compose-typescript/ui/video";
import type { MediaItem } from "rukun-contract";
import { stringResource } from "../../../resources/posts/viewer/strings.ts";
import { Type } from "../../theme/theme.ts";
import { rememberPlayerLabels } from "./player-labels.ts";
import { startLoud } from "./start-loud.ts";

const NO_SOUND = ["M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z", "M16 9.5l5 5M21 9.5l-5 5"];
/** The seek bar and buttons stay reachable below the part that turns on the sound. */
const CONTROLS_HEIGHT = 64;

/** The player over the picture of a video post. `isLoud` when a click asked for it. Only one video has sound at a time. */
export const FeedPlayer = (item: MediaItem, name: string, isLoud: boolean) => {
  const player = rememberPlayerState();
  const wrapper = rememberElementRef();
  Box({ modifier: Modifier.position("absolute", { top: 0, left: 0 }).fillMaxSize().ref(wrapper) }, () => {
    VideoPlayer({
      player, src: item.url, poster: item.posterUrl ?? undefined, contentDescription: name, durationMs: item.durationMs,
      preload: item.posterUrl ? "none" : "metadata", autoplayWhenVisible: true, labels: rememberPlayerLabels(), modifier: Modifier.fillMaxSize(),
    });
    SoundButton(player, item.durationMs, wrapper);
  });
  DisposableEffect(player, () => {
    if (!isLoud) return;
    focusPlayer(wrapper);
    void startLoud(player);
  });
};

/** The button that was pressed goes away, and the keys of the player should work right after it. */
const focusPlayer = (wrapper: ElementRef): void => {
  wrapper.current?.querySelector<HTMLElement>("[data-k-media-player]")?.focus({ preventScroll: true });
};

/** Covers the picture while it plays without sound. */
const SoundButton = (player: PlayerState, durationMs: number | null | undefined, wrapper: ElementRef) => {
  if (!player.isMuted || !player.isPlaying) return;
  Element("button", {
    modifier: Modifier.position("absolute", { top: 0, left: 0, right: 0, bottom: CONTROLS_HEIGHT }).padding(0)
      .css({ border: "0", background: "none", cursor: "pointer" }).focus((m) => m.css({ "outline-offset": "-4px", "outline-color": "#ffffff" })),
    attrs: { type: "button", "aria-label": stringResource("video_sound_on") },
    on: {
      click: () => {
        player.setMuted(false);
        void player.play();
        focusPlayer(wrapper);
      },
    },
  }, () => {
    Element("span", {
      modifier: Modifier.position("absolute", { top: 12, right: 12 }).padding({ horizontal: 10, vertical: 6 }).borderRadius(999)
        .background("rgb(0 0 0 / 0.65)").color("#ffffff").css({ display: "inline-flex", "align-items": "center", gap: "6px" }),
    }, () => {
      Icon(NO_SOUND, { size: 18 });
      if (durationMs) Text(formatMediaTime(durationMs), { style: Type.small });
    });
  });
};

/** A tile in a group of photos that moves without sound while in view. */
export const MovingTile = (item: Pick<MediaItem, "url" | "posterUrl">) => {
  const player = rememberPlayerState({ muted: true });
  VideoSurface({
    player, src: item.url, poster: item.posterUrl ?? undefined, contentScale: "cover", loop: true, preload: item.posterUrl ? "none" : "metadata",
    modifier: Modifier.position("absolute", { top: 0, left: 0 }).attr("tabindex", -1).attr("aria-hidden", "true"),
  });
  AutoplayWhenVisible({ player });
};
