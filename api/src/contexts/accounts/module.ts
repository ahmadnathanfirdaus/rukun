import { createGuessDelay } from "../../shared/http/guess-delay.ts";
import { createRateLimit } from "../../shared/http/rate-limit.ts";
import type { CreateModule } from "../../shared/module.ts";
import { createCardLoader } from "../friends/person-cards.ts";
import { createEnter } from "./enter.ts";
import { accountRoutes } from "./handler.ts";
import { passkeyRoutes } from "./passkey-handler.ts";
import { createPasskeyRepository } from "./passkey-repository.ts";
import { createAccountRepository } from "./repository.ts";
import { createAccountService } from "./service.ts";
import { createSessions } from "./sessions.ts";

const MINUTE = 60_000;

export const createAccountsModule: CreateModule = ({ db, config, events, now, realtime }) => {
  const service = createAccountService({ repository: createAccountRepository(db), loadCards: createCardLoader(db, now), events, now });
  const sessions = createSessions(db, now);
  const { secureCookies } = config;
  const enter = createEnter({ sessions, secureCookies, disconnect: realtime.disconnect });
  return {
    ...accountRoutes({
      service, sessions, enter, secureCookies,
      rates: {
        password: createRateLimit({ limit: 20, windowMillis: 10 * MINUTE, now }),
        demo: createRateLimit({ limit: 60, windowMillis: MINUTE, now }),
        registration: createRateLimit({ limit: 10, windowMillis: 60 * MINUTE, now }),
      },
      guesses: createGuessDelay(now),
      demoLogin: config.demoLogin,
      disconnect: realtime.disconnect,
      now,
    }),
    // Every use asks twice: for the question, and with the answer.
    ...passkeyRoutes({
      service, enter, secureCookies, now, origin: config.origin, repository: createPasskeyRepository(db, now),
      checkRate: createRateLimit({ limit: 60, windowMillis: 10 * MINUTE, now }),
    }),
  };
};
