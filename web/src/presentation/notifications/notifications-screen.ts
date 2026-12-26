import { Alignment, Arrangement, Modifier, Row } from "compose-typescript";
import { Text } from "compose-typescript/ui";
import { stringResource } from "../../resources/notifications/strings.ts";
import { Card } from "../shared/card.ts";
import { CenterColumn } from "../shared/columns.ts";
import { Type } from "../theme/theme.ts";
import { KeepInSync } from "./live-store.ts";
import { NotificationList } from "./notification-list.ts";
import type { NotificationStore } from "./notification-store.ts";
import { ReadAllButton } from "./read-all-button.ts";
import type { AlertCenter } from "./alerts/alert-center.ts";
import { AppCard } from "./app-card.ts";
import { SystemNotificationCard } from "./alerts/system-notification-card.ts";

export const NotificationsScreen = ({ store, alerts }: { store: NotificationStore; alerts: AlertCenter }) => {
  KeepInSync(store);
  CenterColumn(() => {
    Card(() => {
      Row({
        modifier: Modifier.fillMaxWidth().padding({ horizontal: 8 }), verticalAlignment: Alignment.CenterVertically,
        horizontalArrangement: Arrangement.SpaceBetween, wrap: true,
      }, () => {
        Text(stringResource("title"), { as: "h1", style: Type.page });
        ReadAllButton(store);
      });
      SystemNotificationCard({ alerts, place: "page" });
      AppCard();
      NotificationList({ store });
    }, Modifier.padding(8));
  }, 680);
};
