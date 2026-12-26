import { Alignment, Element, Icon, Image, Modifier, Row, mutableStateOf, remember, type ModifierChain } from "compose-typescript";
import { Text } from "compose-typescript/ui";
import { formatMediaTime } from "compose-typescript/video";
import type { MediaItem } from "rukun-contract";
import { Type } from "../../theme/theme.ts";
import { MovingTile } from "../parts.ts";
import { onSeen } from "../shared/on-seen.ts";
import { mayAutoplay } from "./autoplay.ts";

const PLAY = "M8 5l11 7-11 7z";
const fill = Modifier.position("absolute", { top: 0, left: 0 }).fillMaxSize();

/** Play mark and length in the corner of a video. */
export const VideoBadge = (durationMs: number | null | undefined, modifier: ModifierChain = Modifier) => {
  Row({
    modifier: Modifier.position("absolute", { left: 8, bottom: 8 }).padding({ horizontal: 8, vertical: 3 }).borderRadius(999)
      .background("rgb(0 0 0 / 0.65)").color("#ffffff").css({ gap: "4px", "pointer-events": "none" }).then(modifier),
    verticalAlignment: Alignment.CenterVertically,
  }, () => {
    Icon(PLAY, { size: 14 });
    if (durationMs) Text(formatMediaTime(durationMs), { style: Type.small, modifier: Modifier.css({ "font-variant-numeric": "tabular-nums" }) });
  });
};

/** The still of a video, without any code of a player. Its parent gives it a size and a name. */
export const VideoStill = (item: Pick<MediaItem, "url" | "posterUrl">, scale: "cover" | "contain" = "cover") => {
  if (item.posterUrl) return Image({ src: item.posterUrl, contentDescription: "", contentScale: scale, modifier: fill });
  // Without a poster only the file itself has a picture to show.
  Element("video", {
    modifier: fill.css({ "object-fit": scale }), attrs: { src: item.url, preload: "metadata", muted: true, playsinline: true, tabindex: -1, "aria-hidden": "true" },
  });
};

/** A video that fills its place. With `plays` it moves without sound while in view. */
export const VideoTile = (item: Pick<MediaItem, "url" | "posterUrl">, plays: boolean) => {
  const isSeen = remember(() => mutableStateOf(false));
  VideoStill(item);
  if (!plays) return;
  if (isSeen.value) MovingTile(item);
  else Element("div", { modifier: fill.then(onSeen(() => { isSeen.value = mayAutoplay(); })), attrs: { "aria-hidden": "true" } });
};
