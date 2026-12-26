import { Column, DisposableEffect, FocusRequester, Modifier, remember } from "compose-typescript";
import { Colors } from "compose-typescript/ui";
import { type AudioRecorderState, type AudioRecording } from "compose-typescript/audio";
import { AudioPlayer, Waveform } from "compose-typescript/ui/audio";
import { rememberObjectUrl } from "compose-typescript/files";
import { stringResource } from "../../../resources/messages/strings.ts";
import { RoundButton } from "../../shared/buttons.ts";
import { Icons } from "../../shared/icons.ts";
import { ChatIcons } from "../icons.ts";
import { rememberAudioLabels } from "../media/player-labels.ts";
import { PanelMiddle, PanelRow, PanelText, RecordingTime } from "./voice-frame.ts";

const quiet = Modifier.background("transparent").color(Colors.muted);
const send = Modifier.background("transparent").color(Colors.primary);

export interface VoicePanelProps {
  recorder: AudioRecorderState;
  onSend: () => void;
  onCancel: () => void;
}
/** Takes the place of the text field from the first moment of recording until it is sent or thrown away. */
export const VoicePanel = ({ recorder, onSend, onCancel }: VoicePanelProps) => {
  const { status, result } = recorder;
  PanelRow({
    label: stringResource(status === "finished" ? "recording_result" : "recording"),
    onKeyDown: (e) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      // Only the recording goes, not the chat window around it.
      e.preventDefault();
      onCancel();
    },
  }, () => {
    RoundButton({ label: stringResource("recording_cancel"), icon: Icons.trash, onClick: onCancel, modifier: quiet });
    if (status === "finished" && result) Review(result);
    else if (status === "recording") Live(recorder);
    else PanelText(stringResource(status === "starting" ? "recording_waiting" : "recording_finishing"));
    if (status === "recording") StopButton(recorder);
    if (status === "recording" || status === "finished") {
      RoundButton({ label: stringResource("recording_send"), icon: Icons.send, onClick: onSend, modifier: send });
    }
  });
};

/** Changes ten times per second, so it is on its own. */
const Live = (recorder: AudioRecorderState) => {
  PanelMiddle(() => {
    RecordingTime(recorder.elapsedMs);
    Waveform({ peaks: recorder.recentLevels });
  });
};

/** Gets the focus, so whoever started from the keyboard can go on from there. */
const StopButton = (recorder: AudioRecorderState) => {
  const requester = remember(() => new FocusRequester());
  RoundButton({
    label: stringResource("recording_stop"), icon: ChatIcons.stop, onClick: () => void recorder.finish(), modifier: quiet.focusRequester(requester),
  });
  DisposableEffect(requester, () => void requester.requestFocus({ preventScroll: true }));
};

const Review = (recording: AudioRecording) => {
  const url = rememberObjectUrl(recording.file);
  Column({ modifier: Modifier.weight(1).heightIn({ min: 54 }).padding({ horizontal: 6 }).borderRadius(20).background(Colors.surfaceVariant) }, () => {
    if (!url) return;
    AudioPlayer({
      variant: "compact", src: url, durationMs: recording.durationMs, waveform: recording.waveform, speeds: [],
      contentDescription: stringResource("recording_result"), labels: rememberAudioLabels(), modifier: Modifier.widthIn({ min: 0 }),
    });
  });
};
