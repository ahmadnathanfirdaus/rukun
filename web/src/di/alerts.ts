import { createNotificationApiRepository } from "../data/notifications/notification-api-repository.ts";
import { alertSettingsStorage } from "../data/notifications/alert-settings-storage.ts";
import { createPushApiRepository } from "../data/notifications/push-api-repository.ts";
import { AlertCenter } from "../presentation/notifications/alerts/alert-center.ts";
import { releaseBrowser } from "../presentation/notifications/alerts/release-browser.ts";
import { TabTurn } from "../presentation/notifications/alerts/tab-turn.ts";
import { NotificationStore } from "../presentation/notifications/notification-store.ts";
import { http, realtime } from "./network.ts";
import { unreadCounts } from "./notifications.ts";

export const notifications = new NotificationStore(realtime, createNotificationApiRepository(http), unreadCounts);

/** Keeps two open tabs from announcing the same thing. */
export const tabTurn = new TabTurn("rukun-alerts");
export const alerts = new AlertCenter(alertSettingsStorage, tabTurn);
export const push = createPushApiRepository(http);

export const releaseDevice = (): Promise<void> => releaseBrowser(push);
