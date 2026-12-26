import { createRateLimit } from "../../shared/http/rate-limit.ts";
import type { CreateModule } from "../../shared/module.ts";
import { friendRoutes } from "./handler.ts";
import { createCardLoader } from "./person-cards.ts";
import { createFriendRepository } from "./repository.ts";
import { createFriendService } from "./service.ts";

export const createFriendsModule: CreateModule = ({ db, events, now }) =>
  friendRoutes(createFriendService({ repository: createFriendRepository(db), loadCards: createCardLoader(db, now), events, now }), {
    requests: createRateLimit({ limit: 60, windowMillis: 60 * 60_000, now }),
    codes: createRateLimit({ limit: 30, windowMillis: 10 * 60_000, now }),
  });
