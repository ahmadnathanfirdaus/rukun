import type { Me } from "rukun-contract";
import { Reply } from "../../shared/http/endpoint.ts";
import { readSessionCookie, sessionCookie, type Sessions } from "./sessions.ts";

interface Dependencies {
  sessions: Sessions;
  secureCookies: boolean;
  disconnect: (userId: number) => void;
}
export type Enter = (request: Request, me: Me) => Reply;

/** Starts a session, and replaces the one this browser already had, if any. */
export const createEnter = ({ sessions, secureCookies, disconnect }: Dependencies): Enter => (request, me) => {
  const previous = readSessionCookie(request);
  const left = previous && sessions.userOf(previous);
  if (previous) sessions.end(previous);
  if (left) disconnect(left);
  return new Reply(200, me, { "Set-Cookie": sessionCookie(sessions.start(me.id), secureCookies) });
};
