import { createRateLimit } from "../../shared/http/rate-limit.ts";
import type { CreateModule } from "../../shared/module.ts";
import { createCounts } from "../notifications/counts.ts";
import { messageRoutes } from "./handler.ts";
import { trackPresence } from "./presence.ts";
import { createMessageRepository } from "./repository.ts";
import { createMessageService } from "./service.ts";

export const createMessagesModule: CreateModule = ({ db, events, realtime, now }) => {
  const service = createMessageService({ db, repository: createMessageRepository(db), counts: createCounts(db, realtime), events, realtime, now });
  realtime.onClientEvent((userId, event) => service.typing(userId, event.conversationId));
  trackPresence(db, realtime, now);
  return messageRoutes(service, createRateLimit({ limit: 60, windowMillis: 60_000, now }));
};
