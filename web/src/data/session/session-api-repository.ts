import { HttpError, type HttpClient } from "compose-typescript/network";
import type { Me, ValidationErrors } from "rukun-contract";
import type { SessionRepository, SignInResult } from "../../domain/session/session.ts";

const toResult = async (request: Promise<Me>): Promise<SignInResult> => {
  try {
    return { outcome: "ok", me: await request };
  } catch (e) {
    if (!(e instanceof HttpError)) throw e;
    if (e.status === 422) return { outcome: "invalid", errors: (e.body as ValidationErrors).fields };
    return { outcome: e.status === 429 ? "too_many" : "unavailable" };
  }
};

export const createSessionApiRepository = (http: HttpClient): SessionRepository => ({
  me: async (signal) => {
    try {
      return await http.get<Me>("/api/me", { signal });
    } catch (e) {
      if (e instanceof HttpError && e.status === 401) return null;
      throw e;
    }
  },
  signIn: (credentials) => toResult(http.post<Me>("/api/session", credentials)),
  signInAsDemo: () => toResult(http.post<Me>("/api/session/demo", {})),
  register: (registration) => toResult(http.post<Me>("/api/accounts", registration)),
  signOut: () => http.delete("/api/session"),
});
