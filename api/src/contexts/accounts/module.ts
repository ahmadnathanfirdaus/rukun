import { createGuessDelay } from "../../shared/http/guess-delay.ts";
import { createRateLimit } from "../../shared/http/rate-limit.ts";
import type { CreateModule } from "../../shared/module.ts";
import { createCardLoader } from "../friends/person-cards.ts";
import { accountRoutes } from "./handler.ts";
import { createAccountRepository } from "./repository.ts";
import { createAccountService } from "./service.ts";
import { createSessions } from "./sessions.ts";

const MINUTE = 60_000;

export const createAccountsModule: CreateModule = ({ db, config, events, now, realtime }) =>
  accountRoutes({
    service: createAccountService({ repository: createAccountRepository(db), loadCards: createCardLoader(db, now), events, now }),
    sessions: createSessions(db, now),
    rates: {
      password: createRateLimit({ limit: 20, windowMillis: 10 * MINUTE, now }),
      demo: createRateLimit({ limit: 60, windowMillis: MINUTE, now }),
      registration: createRateLimit({ limit: 10, windowMillis: 60 * MINUTE, now }),
    },
    guesses: createGuessDelay(now),
    demoLogin: config.demoLogin,
    secureCookies: config.secureCookies,
    disconnect: realtime.disconnect,
    now,
  });
