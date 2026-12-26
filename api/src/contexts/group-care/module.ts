import { createRateLimit } from "../../shared/http/rate-limit.ts";
import type { CreateModule } from "../../shared/module.ts";
import { createCounts } from "../notifications/counts.ts";
import { groupCareRoutes } from "./handler.ts";
import { listenForGroupCare } from "./listeners.ts";
import { createGroupCareRepository } from "./repository.ts";
import { createGroupCareService } from "./service.ts";

export const createGroupCareModule: CreateModule = ({ db, realtime, events, now }) => {
  const repository = createGroupCareRepository(db);
  listenForGroupCare(events, repository, now);
  return groupCareRoutes(
    createGroupCareService({ db, repository, counts: createCounts(db, realtime), events, now }),
    createRateLimit({ limit: 30, windowMillis: 60 * 60_000, now }),
  );
};
