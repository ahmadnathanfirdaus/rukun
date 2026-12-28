import { createPasskeys, PasskeyRefused } from "compose-typescript/passkeys/server";
import { open, Reply, type Routes } from "../../shared/http/endpoint.ts";
import { Forbidden, NotFound } from "../../shared/http/errors.ts";
import type { Enter } from "./enter.ts";
import type { PasskeyRepository } from "./passkey-repository.ts";
import type { AccountService } from "./service.ts";
import { hashToken } from "./sessions.ts";

const COOKIE = "rukun_passkey";

interface Dependencies {
  service: AccountService;
  repository: PasskeyRepository;
  enter: Enter;
  /** Throws when its key was used too often. */
  checkRate: (key: string) => void;
  /** Public address of the site, when the browser cannot be asked. */
  origin: string | null;
  secureCookies: boolean;
  now: () => number;
}

const readToken = (request: Request): string => new Bun.CookieMap(request.headers.get("Cookie") ?? "").get(COOKIE) ?? "";

export const passkeyRoutes = ({ service, repository, enter, checkRate, origin, secureCookies, now }: Dependencies): Routes => {
  const passkeys = createPasskeys({ site: "Rukun", find: repository.find, list: repository.list, save: repository.save, setCounter: repository.setCounter });

  return {
    /** Everything that addPasskey() and signInWithPasskey() send. */
    "POST /api/passkeys": open(async ({ request, viewerId, clientKey, json }) => {
      const sent = await json();
      checkRate(clientKey);
      const me = viewerId ? service.me(viewerId) : null;
      let reply: Reply | null = null;
      const headers: Record<string, string> = {};
      try {
        const answer = await passkeys.answer(sent, {
          // Requests from other hosts were refused before this. A passkey is also bound to its host by the device itself.
          origin: origin ?? request.headers.get("Origin") ?? new URL(request.url).origin,
          user: me && { id: String(me.id), name: me.email, displayName: me.name },
          keep: (question, seconds) => {
            const token = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64url");
            repository.keepQuestion(hashToken(token), question, now() + seconds * 1000);
            headers["Set-Cookie"] = `${COOKIE}=${token}; Path=/api/passkeys; Max-Age=${seconds}; HttpOnly; SameSite=Strict${secureCookies ? "; Secure" : ""}`;
          },
          take: () => repository.takeQuestion(hashToken(readToken(request))),
          onSignIn: (userId) => { reply = enter(request, service.me(Number(userId))); },
        });
        return reply ?? new Reply(200, answer, headers);
      } catch (error) {
        if (error instanceof PasskeyRefused) throw new Forbidden();
        throw error;
      }
    }),
    "GET /api/me/passkeys": ({ viewerId }) => repository.ofUser(viewerId),
    "DELETE /api/me/passkeys/:id": ({ params, viewerId }) => {
      if (!repository.remove(params.id, viewerId)) throw new NotFound();
    },
  };
};
