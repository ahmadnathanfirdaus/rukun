import type { CreateModule } from "../../shared/module.ts";
import { createCounts } from "./counts.ts";
import { notificationRoutes } from "./handler.ts";
import { listenForNotifications } from "./listeners.ts";
import { createNotificationRepository } from "./repository.ts";
import { createNotificationService } from "./service.ts";

export const createNotificationsModule: CreateModule = ({ db, events, realtime, now }) => {
  const counts = createCounts(db, realtime);
  const service = createNotificationService({ db, repository: createNotificationRepository(db), counts, events, realtime, now });
  listenForNotifications(events, service);
  return notificationRoutes(service, counts);
};
