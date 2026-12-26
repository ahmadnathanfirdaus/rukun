import type { GuessDelay } from "../../shared/http/guess-delay.ts";
import type { Me } from "rukun-contract";
import { parseCursor, parseLimit } from "../../shared/http/cursor.ts";
import { open, Reply, type Routes } from "../../shared/http/endpoint.ts";
import { NotFound, ValidationFailed } from "../../shared/http/errors.ts";
import type { AccountService } from "./service.ts";
import { expiredSessionCookie, readSessionCookie, sessionCookie, type Sessions } from "./sessions.ts";
import { parseCredentials, parsePasswordChange, parseProfileUpdate, parseRegistration } from "./validation.ts";

/** Each one throws when its key was used too often. */
export interface RateChecks {
  password: (key: string) => void;
  demo: (key: string) => void;
  registration: (key: string) => void;
}
interface Dependencies {
  service: AccountService;
  sessions: Sessions;
  rates: RateChecks;
  guesses: GuessDelay;
  demoLogin: boolean;
  secureCookies: boolean;
  /** Closes live connections, which only check the session when they open. */
  disconnect: (userId: number) => void;
  now: () => number;
}

/** "2026-12", or null when it was left out. */
const readMonth = (query: URLSearchParams): string | null => {
  const month = query.get("month");
  if (month && !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new ValidationFailed({ month: "invalid" });
  return month || null;
};

export const accountRoutes = ({ service, sessions, rates, guesses, demoLogin, secureCookies, disconnect, now }: Dependencies): Routes => {
  /** Replaces the session this browser already had, if any. */
  const enter = (request: Request, me: Me): Reply => {
    const previous = readSessionCookie(request);
    const left = previous && sessions.userOf(previous);
    if (previous) sessions.end(previous);
    if (left) disconnect(left);
    return new Reply(200, me, { "Set-Cookie": sessionCookie(sessions.start(me.id), secureCookies) });
  };

  return {
    "GET /api/me": ({ viewerId }) => service.me(viewerId),
    "POST /api/session": open(async ({ request, clientKey, json }) => {
      const credentials = parseCredentials(await json());
      rates.password(`ip:${clientKey}`);
      const account = credentials.email.toLowerCase();
      guesses.guess(account);
      const me = await service.signIn(credentials);
      guesses.forget(account);
      return enter(request, me);
    }),
    "POST /api/session/demo": open(({ request, clientKey }) => {
      if (!demoLogin) throw new NotFound();
      rates.demo(clientKey);
      return enter(request, service.signInAsDemo());
    }),
    "DELETE /api/session": open(({ request, viewerId }) => {
      const token = readSessionCookie(request);
      if (token) sessions.end(token);
      if (viewerId) disconnect(viewerId);
      return new Reply(200, null, { "Set-Cookie": expiredSessionCookie(secureCookies) });
    }),
    "POST /api/accounts": open(async ({ request, clientKey, json }) => {
      const account = parseRegistration(await json(), now());
      rates.registration(clientKey);
      return enter(request, await service.register(account));
    }),
    "PUT /api/me/password": async ({ request, viewerId, json }) => {
      const change = parsePasswordChange(await json());
      rates.password(`user:${viewerId}`);
      await service.changePassword(viewerId, change);
      sessions.endOthers(viewerId, readSessionCookie(request)!);
      disconnect(viewerId);
    },
    "PATCH /api/me/profile": async ({ viewerId, json }) => service.updateProfile(viewerId, parseProfileUpdate(await json())),
    "GET /api/users/:username": ({ params, viewerId }) => service.profile(params.username, viewerId),
    "GET /api/users/:username/photos": ({ params, query, viewerId }) =>
      service.photos(params.username, viewerId, readMonth(query), parseCursor(query.get("cursor")), parseLimit(query.get("limit"), 12)),
    "GET /api/users/:username/photos/months": ({ params, viewerId }) => service.photoMonths(params.username, viewerId),
  };
};
