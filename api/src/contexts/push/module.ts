import type { CreateModule } from "../../shared/module.ts";
import { createCounts } from "../notifications/counts.ts";
import { pushRoutes } from "./handler.ts";
import { createQueue } from "./queue.ts";
import { createPushRepository } from "./repository.ts";
import { createPushService } from "./service.ts";

export const createPushModule: CreateModule = ({ db, config, events, realtime, sendPush, now }) => {
  const service = createPushService({
    repository: createPushRepository(db), counts: createCounts(db, realtime), config: config.push, enqueue: createQueue(), send: sendPush, realtime, now,
  });
  events.on("message.sent", service.announceMessage);
  events.on("notification.created", service.announceNotification);
  return pushRoutes(service);
};
