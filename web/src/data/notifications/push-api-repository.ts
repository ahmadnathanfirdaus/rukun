import type { HttpClient } from "compose-typescript/network";
import type { PushRepository } from "../../domain/notifications/push-repository.ts";

const PATH = "/api/push/subscription";

export const createPushApiRepository = (http: HttpClient): PushRepository => ({
  publicKey: async () => (await http.get<{ publicKey: string }>("/api/push/key")).publicKey,
  save: (subscription) => http.put(PATH, subscription),
  remove: (endpoint) => http.delete(PATH, { body: { endpoint } }),
});
