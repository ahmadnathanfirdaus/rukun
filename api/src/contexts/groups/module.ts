import type { CreateModule } from "../../shared/module.ts";
import { createCounts } from "../notifications/counts.ts";
import { groupRoutes } from "./handler.ts";
import { createGroupRepository } from "./repository.ts";
import { createGroupService } from "./service.ts";

export const createGroupsModule: CreateModule = ({ db, realtime, summarizeGroups, events, now }) =>
  groupRoutes(createGroupService({
    db, repository: createGroupRepository(db), summarize: summarizeGroups, counts: createCounts(db, realtime), events, now,
  }));
