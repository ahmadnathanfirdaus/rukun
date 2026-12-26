import { Alignment, Arrangement, Modifier, Row } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import type { DeviceErrorKind } from "compose-typescript/permissions";
import { stringResource as commonString } from "../../../resources/common/strings.ts";
import { stringResource } from "../../../resources/messages/strings.ts";
import { RoundButton } from "../../shared/buttons.ts";
import { Icons } from "../../shared/icons.ts";
import { Type } from "../../theme/theme.ts";

const quiet = Modifier.background("transparent").color(Colors.muted);

const REASONS = {
  denied: "mic_denied", "not-found": "mic_missing", "in-use": "mic_busy", unsupported: "mic_unsupported", insecure: "mic_unsupported",
  timeout: "mic_failed", unknown: "mic_failed",
} as const satisfies Record<DeviceErrorKind, string>;

/** Why there is no recording. Everything else in the conversation keeps working. */
export const VoiceProblem = ({ kind, onDismiss }: { kind: DeviceErrorKind; onDismiss: () => void }) => {
  Row({
    modifier: Modifier.fillMaxWidth().padding({ left: 16, right: 8, top: 8 }).css({ "flex-shrink": "0" }).attr("role", "alert"),
    horizontalArrangement: Arrangement.spacedBy(8), verticalAlignment: Alignment.CenterVertically,
  }, () => {
    Text(`${stringResource(REASONS[kind])} ${stringResource("mic_other_ways")}`, { style: Type.small, modifier: Modifier.weight(1) });
    RoundButton({ size: 32, label: commonString("close"), icon: Icons.close, onClick: onDismiss, modifier: quiet });
  });
};
