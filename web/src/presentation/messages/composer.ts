import {
  Alignment, Arrangement, Box, DisposableEffect, FocusRequester, Icon, Modifier, Row, lazyComposable, mutableStateOf, remember,
} from "compose-typescript";
import { Colors, DropdownMenu, DropdownMenuItem, Text, TextArea } from "compose-typescript/ui";
import { onPasteFiles, rememberFilePicker, type PickedFiles } from "compose-typescript/files";
import { rememberPermissionState } from "compose-typescript/permissions";
import { ATTACHMENT_ACCEPT, FILE_ACCEPT, PICTURE_ACCEPT } from "../../domain/messages/attachment-rules.ts";
import { stringResource } from "../../resources/messages/strings.ts";
import { PartFailed } from "../notifications/part-failed.ts";
import { whenNear } from "../notifications/when-near.ts";
import { RoundButton } from "../shared/buttons.ts";
import { Icons } from "../shared/icons.ts";
import { Type } from "../theme/theme.ts";
import type { ChatThread } from "./chat-thread.ts";
import { ChatIcons } from "./icons.ts";
import { HoldGesture } from "./voice/hold-gesture.ts";
import { HoldStrip } from "./voice/hold-strip.ts";
import { PanelRow, PanelText } from "./voice/voice-frame.ts";
import { VoiceProblem } from "./voice/voice-problem.ts";
import { VoiceSession } from "./voice/voice-session.ts";

const AttachmentTray = lazyComposable(() => import("./attachments/attachment-tray.ts").then((m) => m.AttachmentTray), { error: PartFailed });
const VoiceRecorder = lazyComposable(() => import("./voice/voice-recorder.ts").then((m) => m.VoiceRecorder), {
  placeholder: ({ session }) => {
    if (session.isHeld) return HoldStrip({ session, elapsedMs: 0 });
    PanelRow({ label: stringResource("recording") }, () => PanelText(stringResource("recording_starting")));
  },
  error: PartFailed,
});

const MAX_LENGTH = 4000;
const MAX_LINES = 5;
// The buttons are a little lower than the field.
const quiet = Modifier.background("transparent").color(Colors.primary).margin({ bottom: 2 });
const nearTray = quiet.then(whenNear(AttachmentTray.preload));
/** Its touches never scroll, and holding it opens no menu of the browser. */
const microphoneLook = quiet.css({ "touch-action": "none", "user-select": "none", "-webkit-touch-callout": "none" })
  .on("pointerenter", () => void VoiceRecorder.preload()).on("focusin", () => void VoiceRecorder.preload()).on("contextmenu", (e: Event) => e.preventDefault());
/** Above the strip that covers the rest while it is held. */
const heldLook = microphoneLook.position("relative").zIndex(2).background(Colors.primary).color(Colors.onPrimary).css({ transform: "scale(1.25)" });
/** The field of the framework in the look of Rukun: gray, round, and without a border. */
const fieldLook = Modifier.weight(1).css({
  "--ui-colors-surface": Colors.surfaceVariant, "--ui-colors-controlOutline": "transparent", "--ui-corners-small": "22px",
  "font-size": "max(1rem, 16px)", "line-height": String(Type.body.lineHeight),
});

export interface ComposerProps {
  thread: ChatThread;
  /** The text field takes the focus once for every new number; 0 leaves the focus alone. */
  focusRequest: number;
}
/** Text field with files and voice messages. Enter sends, Shift+Enter starts a new line. */
export const Composer = ({ thread, focusRequest }: ComposerProps) => {
  const field = remember(() => new FocusRequester());
  const microphone = remember(() => new FocusRequester());
  const voice = remember(() => new VoiceSession());
  const isPanel = voice.isActive && !voice.isHeld;

  DisposableEffect(focusRequest, () => {
    if (thread.takeFocus(focusRequest)) field.requestFocus({ preventScroll: true });
  });
  const quotes = thread.quoteCount.value;
  const seenQuotes = remember(thread, () => ({ count: quotes }));
  DisposableEffect(quotes, () => {
    if (quotes === seenQuotes.count) return;
    seenQuotes.count = quotes;
    field.requestFocus({ preventScroll: true });
  });
  // The panel takes the focus with it when it goes.
  DisposableEffect(isPanel, () => {
    if (!isPanel) return;
    return () => {
      if (!document.activeElement || document.activeElement === document.body) queueMicrotask(() => microphone.requestFocus({ preventScroll: true }));
    };
  });

  Box({ modifier: Modifier.fillMaxWidth().position("relative").css({ "flex-shrink": "0" }) }, () => {
    if (voice.isActive) VoiceRecorder({ session: voice, onSend: (recording) => thread.sendVoice(recording) });
    if (!isPanel) WritingArea({ thread, field, microphone, voice });
  });
};

interface WritingAreaProps {
  thread: ChatThread;
  field: FocusRequester;
  microphone: FocusRequester;
  voice: VoiceSession;
}
const WritingArea = ({ thread, field, microphone, voice }: WritingAreaProps) => {
  const { attachments } = thread;
  const text = thread.draft.value;
  const hasFiles = attachments.items.value.length > 0;
  const hasContent = Boolean(text.trim()) || hasFiles;
  const add = (picked: PickedFiles) => {
    attachments.add(picked);
    field.requestFocus({ preventScroll: true });
  };
  if (voice.problem) VoiceProblem({ kind: voice.problem, onDismiss: voice.dismissProblem });
  if (hasFiles || attachments.rejected.value.length) AttachmentTray({ drafts: attachments });
  Row({ modifier: Modifier.fillMaxWidth().padding(8), verticalAlignment: Alignment.Bottom, horizontalArrangement: Arrangement.spacedBy(4) }, () => {
    AttachMenu({ onPick: add });
    TextArea({
      label: stringResource("write"), hideLabel: true, placeholder: `${stringResource("write")}…`, autoGrow: true, maxRows: MAX_LINES, maxLength: MAX_LENGTH,
      value: text, onValueChange: (value) => thread.edit(value),
      modifier: fieldLook.focusRequester(field).then(onPasteFiles(add, { accept: ATTACHMENT_ACCEPT })),
      // Not called while Enter confirms a word in Japanese or Chinese input.
      onKeyEvent: (e) => {
        if (e.key !== "Enter" || e.shiftKey) return false;
        thread.submit();
        return true;
      },
    });
    if (hasContent) {
      RoundButton({ label: stringResource("send"), icon: Icons.send, onClick: () => { thread.submit(); field.requestFocus(); }, modifier: quiet });
      return;
    }
    MicrophoneButton({ voice, requester: microphone });
    RoundButton({ label: stringResource("send_like"), icon: Icons.like, onClick: () => thread.write("👍"), modifier: quiet });
  });
};

/** Click to record with buttons for the rest, or hold it: letting go sends, and sliding to the left throws away. */
const MicrophoneButton = ({ voice, requester }: { voice: VoiceSession; requester: FocusRequester }) => {
  const permission = rememberPermissionState("microphone");
  const hold = remember(() => new HoldGesture({
    click: () => voice.start(false, permission.isGranted),
    start: () => voice.start(true, permission.isGranted),
    move: (x) => voice.move(x), release: () => voice.release(), interrupt: voice.keepOpen,
  }));
  DisposableEffect(hold, () => hold.stop);
  RoundButton({
    label: stringResource("record"), icon: ChatIcons.microphone, onClick: hold.onClick,
    modifier: (voice.isHeld ? heldLook : microphoneLook).focusRequester(requester).on("pointerdown", hold.onPointerDown),
  });
};

const AttachMenu = ({ onPick }: { onPick: (picked: PickedFiles) => void }) => {
  const expanded = remember(() => mutableStateOf(false));
  const pictures = rememberFilePicker({ accept: PICTURE_ACCEPT, multiple: true, onPick });
  const files = rememberFilePicker({ accept: FILE_ACCEPT, multiple: true, onPick });
  const close = () => { expanded.value = false; };
  const Choice = (icon: string | string[], label: string, open: () => void) => {
    DropdownMenuItem({ onClick: () => { close(); open(); }, leadingIcon: () => Icon(icon) }, () => Text(label, { style: Type.body }));
  };
  Box({ modifier: Modifier.position("relative") }, () => {
    RoundButton({
      label: stringResource("attach"), icon: Icons.plus, onClick: () => { expanded.value = !expanded.value; },
      modifier: nearTray.attr("aria-haspopup", "menu").attr("aria-expanded", String(expanded.value)),
    });
    DropdownMenu({ expanded: expanded.value, onDismissRequest: close, label: stringResource("attach") }, () => {
      Choice(Icons.photo, stringResource("attach_media"), pictures.open);
      Choice(ChatIcons.file, stringResource("attach_file"), files.open);
    });
  });
};
