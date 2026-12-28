import type { HttpClient } from "compose-typescript/network";
import { addPasskey } from "compose-typescript/passkeys";
import type { Passkey } from "rukun-contract";
import type { PasskeyRepository } from "../../domain/people/passkeys.ts";
import { PASSKEYS, problemOf } from "./passkey-problem.ts";

export const createPasskeyApiRepository = (http: HttpClient): PasskeyRepository => ({
  list: (signal) => http.get<Passkey[]>("/api/me/passkeys", { signal }),
  add: async () => {
    try {
      await addPasskey(PASSKEYS);
      return null;
    } catch (error) {
      return problemOf(error);
    }
  },
  remove: async (id) => { await http.delete(`/api/me/passkeys/${encodeURIComponent(id)}`); },
});
