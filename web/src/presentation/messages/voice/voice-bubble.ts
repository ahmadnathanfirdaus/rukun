import { Box, DisposableEffect, Modifier } from "compose-typescript";
import { Colors } from "compose-typescript/ui";
import { rememberAudioPlayerState } from "compose-typescript/audio";
import { AudioPlayer } from "compose-typescript/ui/audio";
import type { ChatMedia } from "../../../domain/messages/message-log.ts";
import { stringResource } from "../../../resources/messages/strings.ts";
import { Tones } from "../../theme/theme.ts";
import { rememberAudioLabels } from "../media/player-labels.ts";
import type { VoiceQueue } from "./voice-queue.ts";

export interface VoiceBubbleProps {
  messageKey: string;
  media: ChatMedia;
  isMine: boolean;
  senderName: string;
  queue: VoiceQueue;
}
/** A voice message, or a sound file that was attached. */
export const VoiceBubble = ({ messageKey, media, isMine, senderName, queue }: VoiceBubbleProps) => {
  const player = rememberAudioPlayerState();
  const { hasEnded } = player;
  DisposableEffect(player, () => queue.join(messageKey, player));
  DisposableEffect(hasEnded, () => {
    if (hasEnded) queue.ended(messageKey);
  });
  Box({
    // The clock moves every second, which nobody wants read aloud as if it were a new message.
    modifier: Modifier.width(264).css({ "max-width": "100%" }).padding({ horizontal: 8, vertical: 2 }).borderRadius(18)
      .background(isMine ? Tones.primarySoft : Colors.surfaceVariant).attr("aria-live", "off"),
  }, () => AudioPlayer({
    player, variant: "compact", src: media.url, durationMs: media.durationMs, waveform: media.waveform,
    contentDescription: stringResource("voice_of", senderName), labels: rememberAudioLabels(),
  }));
};
