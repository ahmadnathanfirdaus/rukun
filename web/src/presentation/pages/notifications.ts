import { DisposableEffect, type PageMetaBuilder, type PageProps } from "compose-typescript";
import { alerts, notifications } from "../../di/alerts.ts";
import { background } from "../../di/notifications.ts";
import { getString } from "../../resources/notifications/strings.ts";
import { NotificationsScreen } from "../notifications/notifications-screen.ts";

export const meta: PageMetaBuilder = ({ locale }) => ({ title: `${getString(locale, "title")} | Rukun` });

const NotificationsPage = (_p: PageProps) => {
  // The settings on this page tell how push messages stand.
  DisposableEffect(true, background.start);
  NotificationsScreen({ store: notifications, alerts });
};
export default NotificationsPage;
