import { createUnreadCountsApiRepository } from "../data/notifications/notification-api-repository.ts";
import { BackgroundTasks } from "../presentation/notifications/background-tasks.ts";
import { UnreadCountsStore } from "../presentation/notifications/unread-counts-store.ts";
import { http, realtime } from "./network.ts";

/** Part of the first download, so everything else about notifications is in alerts.ts. */

/** Also holds the number of friend requests, for the badge on the friends tab. */
export const unreadCounts = new UnreadCountsStore(realtime, createUnreadCountsApiRepository(http));
export const background = new BackgroundTasks(realtime);

/** Longer than this nobody waits to sign out. */
const PATIENCE_MS = 4000;
/**
 * Call it before signing out, while the session still counts: this browser gets no more news of this person, and nothing
 * of theirs stays stored. Never fails; without a connection the server forgets the browser together with the session.
 */
export const forgetDevice = (): Promise<void> => Promise.race([
  import("./alerts.ts").then(({ releaseDevice }) => releaseDevice()).catch(() => {}),
  new Promise<void>((done) => setTimeout(done, PATIENCE_MS)),
]);
