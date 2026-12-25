import type { CreateModule } from "../../shared/module.ts";
import { eventRoutes } from "./handler.ts";
import { createEventRepository } from "./repository.ts";
import { createEventService } from "./service.ts";

export const createEventsModule: CreateModule = ({ db, events, now }) =>
  eventRoutes(createEventService({ db, repository: createEventRepository(db), events, now }));
