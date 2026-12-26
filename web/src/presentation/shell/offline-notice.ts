import { Alignment, Arrangement, Icon, Modifier, Row } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import { rememberNetworkStatus } from "compose-typescript/device";
import { stringResource } from "../../resources/shell/strings.ts";
import { Type } from "../theme/theme.ts";

const CLOUD_OFF = ["M3 3l18 18", "M8 8a5 5 0 0 0-1.5 10H17", "M10.5 6.2A5 5 0 0 1 16.6 10 4 4 0 0 1 20 16"];

/** Says why nothing new arrives. What is on the page can still be read. */
export const OfflineNotice = () => {
  if (rememberNetworkStatus().isOnline) return;
  Row({
    modifier: Modifier.fillMaxWidth().padding({ horizontal: 16, vertical: 8 }).background(Colors.inverseSurface).color(Colors.onInverseSurface).attr("role", "status"),
    verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(8, Arrangement.Center),
  }, () => {
    Icon(CLOUD_OFF, { size: 18 });
    Text(stringResource("offline_notice"), { style: Type.small });
  });
};
