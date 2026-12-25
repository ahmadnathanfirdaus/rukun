import { DisposableEffect, remember } from "compose-typescript";
import { rememberAudioRecorder, type AudioRecording } from "compose-typescript/audio";
import { WAVEFORM_BARS } from "../attachments/waveform-bars.ts";
import { HoldStrip } from "./hold-strip.ts";
import { MAX_RECORDING_MS } from "./voice-frame.ts";
import { VoicePanel } from "./voice-panel.ts";
import type { VoiceSession } from "./voice-session.ts";

/** Let go sooner than this, the recording goes on as if the button was clicked. */
const SHORTEST_HOLD_MS = 700;

export interface VoiceRecorderProps {
  session: VoiceSession;
  onSend: (recording: AudioRecording) => void;
}
/** Records from the moment it is on the page. Leaving lets go of the microphone. */
export const VoiceRecorder = ({ session, onSend }: VoiceRecorderProps) => {
  const recorder = rememberAudioRecorder({ maxDurationMs: MAX_RECORDING_MS, waveformBars: WAVEFORM_BARS, fileName: "voice-message" });
  const sending = remember(() => ({ isOn: false }));
  const send = async () => {
    sending.isOn = true;
    const recording = await recorder.finish();
    sending.isOn = false;
    if (!recording) return;
    session.end();
    onSend(recording);
  };
  DisposableEffect(session, recorder, () => session.connect((maySend) => {
    if (recorder.status !== "recording" || recorder.elapsedMs < SHORTEST_HOLD_MS) return false;
    void (maySend ? send() : recorder.finish());
    return maySend;
  }));
  DisposableEffect(recorder, () => void recorder.start());
  const problem = recorder.error?.kind;
  DisposableEffect(problem, () => {
    if (problem) session.fail(problem);
  });
  // The time limit ends a recording by itself. The person then decides what happens with it.
  const isDone = recorder.status === "finished";
  DisposableEffect(isDone, () => {
    if (isDone && !sending.isOn) session.keepOpen();
  });

  if (session.isHeld) HoldStrip({ session, elapsedMs: recorder.elapsedMs, isFinishing: recorder.status === "finishing" });
  else VoicePanel({ recorder, onSend: () => void send(), onCancel: session.end });
};
