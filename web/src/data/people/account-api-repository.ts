import { HttpError, type HttpClient } from "compose-typescript/network";
import type { ValidationErrors } from "rukun-contract";
import type { AccountRepository } from "../../domain/people/account.ts";

export const createAccountApiRepository = (http: HttpClient): AccountRepository => ({
  changePassword: async (current, next) => {
    try {
      await http.put("/api/me/password", { current, next });
      return { outcome: "ok" };
    } catch (e) {
      if (!(e instanceof HttpError)) throw e;
      if (e.status === 422) return { outcome: "invalid", errors: (e.body as ValidationErrors).fields };
      if (e.status === 429) return { outcome: "too_many" };
      throw e;
    }
  },
});
