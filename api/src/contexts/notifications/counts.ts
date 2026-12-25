import type { Database } from "bun:sqlite";
import type { UnreadCounts } from "rukun-contract";
import type { RealtimeHub } from "../../shared/realtime/hub.ts";
import { createNotificationRepository } from "./repository.ts";

/** The numbers on the header buttons. Call `push` after anything that may change them for these people. */
export const createCounts = (db: Database, realtime: RealtimeHub) => {
  const repository = createNotificationRepository(db);
  return {
    of: (userId: number): UnreadCounts => repository.unreadCounts(userId),
    push: (userIds: Iterable<number>): void => {
      for (const id of new Set(userIds)) {
        if (realtime.isConnected(id)) realtime.send([id], { type: "counts", counts: repository.unreadCounts(id) });
      }
    },
  };
};
export type Counts = ReturnType<typeof createCounts>;
