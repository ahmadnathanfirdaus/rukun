import { Alignment, Arrangement, Element, Modifier, Row, type Content } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import { stringResource } from "../../../resources/messages/strings.ts";
import { Tones, Type } from "../../theme/theme.ts";

/** The same length as on other messengers, and well below the largest file the server takes. */
export const MAX_RECORDING_MS = 5 * 60_000;

/** "1:05" */
const timeText = (millis: number) => `${Math.floor(millis / 60_000)}:${String(Math.floor(millis / 1000) % 60).padStart(2, "0")}`;

/** Takes the place of the text field, and is as high. */
export const PanelRow = ({ label, onKeyDown }: { label: string; onKeyDown?: (e: KeyboardEvent) => void }, content: Content) => {
  const look = Modifier.fillMaxWidth().padding(8).css({ "flex-shrink": "0" }).semantics(label).attr("role", "group");
  Row({ modifier: onKeyDown ? look.on("keydown", onKeyDown) : look, verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(4) }, content);
};
export const PanelMiddle = (content: Content) => {
  Row({
    modifier: Modifier.weight(1).heightIn({ min: 40 }).padding({ horizontal: 12 }).borderRadius(20).background(Colors.surfaceVariant),
    verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(8),
  }, content);
};
export const PanelText = (text: string) => {
  PanelMiddle(() => Text(text, { style: Type.small, color: Colors.muted, modifier: Modifier.attr("role", "status") }));
};

/** Red dot and how long it has been recording. */
export const RecordingTime = (elapsedMs: number) => {
  Element("span", {
    modifier: Modifier.size(10).borderRadius("50%").background(Tones.badge).css({ "flex-shrink": "0" }), attrs: { "data-k-motion": "pulse", "aria-hidden": "true" },
  });
  Text(timeText(elapsedMs), {
    style: Type.small, modifier: Modifier.css({ "font-variant-numeric": "tabular-nums", "flex-shrink": "0" })
      .attr("role", "timer").semantics(stringResource("recording_time", timeText(elapsedMs), timeText(MAX_RECORDING_MS))),
  });
};
