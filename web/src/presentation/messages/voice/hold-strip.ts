import { Alignment, Arrangement, Icon, Modifier, Row } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import { stringResource } from "../../../resources/messages/strings.ts";
import { Icons } from "../../shared/icons.ts";
import { Type } from "../../theme/theme.ts";
import { CANCEL_DISTANCE, type VoiceSession } from "./voice-session.ts";
import { RecordingTime } from "./voice-frame.ts";

/** Lies over the text field while the button is held. The field stays below, so the keyboard of a phone stays open. */
export const HoldStrip = ({ session, elapsedMs, isFinishing = false }: { session: VoiceSession; elapsedMs: number; isFinishing?: boolean }) => {
  const { slide } = session;
  Row({
    modifier: Modifier.position("absolute", { top: 0, right: 0, bottom: 0, left: 0 }).zIndex(1).padding({ left: 20, right: 108 }).background(Colors.surface)
      .semantics({ role: "group", label: stringResource("recording") }).css({ "user-select": "none", "-webkit-user-select": "none", overflow: "hidden" }),
    verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(8),
  }, () => {
    RecordingTime(elapsedMs);
    Row({
      modifier: Modifier.weight(1).color(Colors.muted).css({ "justify-content": "flex-end" })
        .style({ transform: `translateX(${-slide / 2}px)`, opacity: String(1 - (0.7 * slide) / CANCEL_DISTANCE) }),
      verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(4),
    }, () => {
      if (!isFinishing) Icon(Icons.chevronLeft, { size: 16 });
      Text(stringResource(isFinishing ? "recording_finishing" : "hold_to_cancel"), { style: Type.small, maxLines: 1 });
    });
  });
};
