import { Alignment, Arrangement, Modifier, Row, type MutableState } from "compose-typescript";
import { Text } from "compose-typescript/ui";
import { stringResource } from "../../resources/notifications/strings.ts";
import { Type } from "../theme/theme.ts";
import type { AlertCenter } from "./alerts/alert-center.ts";
import { SystemNotificationCard } from "./alerts/system-notification-card.ts";
import { PopupFooter } from "./header-popup.ts";
import { KeepInSync } from "./live-store.ts";
import { NotificationList } from "./notification-list.ts";
import type { NotificationStore } from "./notification-store.ts";
import { ReadAllButton } from "./read-all-button.ts";

/** What the header button opens. */
export const NotificationsPanel = ({ store, alerts, popup }: { store: NotificationStore; alerts: AlertCenter; popup: MutableState<boolean> }) => {
  KeepInSync(store);
  Row({
    modifier: Modifier.fillMaxWidth().padding({ horizontal: 8, vertical: 4 }), verticalAlignment: Alignment.CenterVertically,
    horizontalArrangement: Arrangement.SpaceBetween, wrap: true,
  }, () => {
    Text(stringResource("title"), { as: "h2", style: Type.page });
    ReadAllButton(store);
  });
  SystemNotificationCard({ alerts, place: "menu" });
  NotificationList({ store, popup });
  PopupFooter({ href: "/notifications", label: stringResource("see_all"), popup });
};
