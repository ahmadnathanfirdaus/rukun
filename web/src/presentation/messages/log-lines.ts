import { Alignment, Arrangement, Box, Modifier, Row, rememberLocale } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import { stringResource } from "../../resources/messages/strings.ts";
import { Type } from "../theme/theme.ts";
import { formatSectionTime } from "./section-time.ts";

/** Day and time between messages. */
export const DateLine = (at: string, withDay: boolean) => {
  Text(formatSectionTime(at, rememberLocale(), withDay), {
    as: "p", style: Type.small, color: Colors.muted, fontWeight: 600, textAlign: "center", modifier: Modifier.fillMaxWidth().padding({ top: 16, bottom: 12 }),
  });
};

/** Below the picture that goes with the messages. */
export const SenderLine = (name: string) => {
  Text(name, { style: Type.small, color: Colors.muted, modifier: Modifier.css({ display: "block" }).padding({ left: 48, bottom: 2 }) });
};

const line = Modifier.weight(1).height(1).background(Colors.primary).alpha(0.4);
/** Above the first message that was new when the conversation was opened. */
export const UnreadLine = () => {
  Row({ modifier: Modifier.fillMaxWidth().padding({ top: 8, bottom: 12 }), verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(12) }, () => {
    Box({ modifier: line });
    Text(stringResource("unread_from_here"), { style: Type.small, color: Colors.primary, fontWeight: 600 });
    Box({ modifier: line });
  });
};
