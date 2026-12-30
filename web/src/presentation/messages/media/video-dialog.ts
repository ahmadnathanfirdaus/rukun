import { DisposableEffect, Modifier } from "compose-typescript";
import { FullScreenDialog } from "compose-typescript/ui";
import { rememberPlayerState } from "compose-typescript/video";
import { VideoPlayer } from "compose-typescript/ui/video";
import type { ChatMedia } from "../../../domain/messages/message-log.ts";
import { stringResource } from "../../../resources/common/strings.ts";
import { RoundButton } from "../../shared/buttons.ts";
import { Icons } from "../../shared/icons.ts";
import { rememberVideoLabels } from "./player-labels.ts";

const onBlack = Modifier.background("rgb(255 255 255 / 0.16)").color("#fff");

/** A video over the whole screen. It starts by itself, because opening it was a click on "play". */
export const VideoDialog = (p: { media: ChatMedia | null; label: string; onDismiss: () => void }) => {
  const { media, label, onDismiss } = p;
  FullScreenDialog({
    open: media !== null, onDismissRequest: onDismiss, label, dismissOnBack: true,
    modifier: Modifier.background("#000").css({ display: "grid", "place-items": "center" }).height("100%"),
  }, () => {
    if (!media) return;
    const ratio = media.width && media.height ? media.width / media.height : 16 / 9;
    // Below the close button, and never higher than the screen.
    VideoContent(media, label, Modifier.width(`min(100%, calc((100dvh - 120px) * ${ratio.toFixed(4)}))`));
    RoundButton({
      label: stringResource("close"), icon: Icons.close, onClick: onDismiss,
      modifier: onBlack.position("absolute", { top: "max(12px, env(safe-area-inset-top))", right: 12 }),
    });
  });
};

const VideoContent = (media: ChatMedia, label: string, modifier: ReturnType<typeof Modifier.width>) => {
  const player = rememberPlayerState();
  DisposableEffect(player, () => void player.play());
  VideoPlayer({
    player, src: media.url, poster: media.posterUrl ?? undefined, width: media.width || undefined, height: media.height || undefined,
    durationMs: media.durationMs, contentDescription: label, labels: rememberVideoLabels(), modifier,
  });
};
