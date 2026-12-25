import { Alignment, Box, Element, Icon, Modifier } from "compose-typescript";
import { stringResource } from "../../../resources/posts/strings.ts";

const PLAY = "M8 5l11 7-11 7z";
const cover = Modifier.position("absolute", { top: 0, right: 0, bottom: 0, left: 0 });

/** Tells a video from a photo before its player is there. With `onPlay` the whole picture is a button. */
export const PlayMark = (onPlay?: () => void, name?: string, near?: () => void) => {
  if (!onPlay) return Mark();
  Element("button", {
    modifier: cover.padding(0).css({ border: "0", background: "none", cursor: "pointer" }).focus((m) => m.css({ "outline-offset": "-4px", "outline-color": "#ffffff" })),
    attrs: { type: "button", "aria-label": name ? `${stringResource("video_play")}: ${name}` : stringResource("video_play") },
    on: { click: onPlay, pointerenter: near, focus: near },
  }, () => Mark());
};

const Mark = () => {
  Box({ modifier: cover.css({ "pointer-events": "none" }), contentAlignment: Alignment.Center }, () => {
    Box({ modifier: Modifier.size(64).borderRadius("50%").background("rgb(0 0 0 / 0.65)").color("#ffffff"), contentAlignment: Alignment.Center }, () => Icon(PLAY, { size: 32 }));
  });
};
