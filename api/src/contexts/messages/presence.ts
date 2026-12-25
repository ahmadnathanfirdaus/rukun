import { ONLINE_WINDOW_MS } from "../../shared/people.ts";
import type { Database } from "bun:sqlite";
import type { RealtimeHub } from "../../shared/realtime/hub.ts";
import { createPresenceRepository } from "./presence-repository.ts";

/** Well inside the window in which last_seen_at counts as online. */
const HEARTBEAT_MS = 60_000;

/**
 * Tells connected friends who comes and goes. People with an open tab may send no requests for a long time,
 * so their last_seen_at is refreshed while they stay connected.
 */
export const trackPresence = (db: Database, realtime: RealtimeHub, now: () => number): void => {
  const repository = createPresenceRepository(db);
  const connected = new Set<number>();
  let heartbeat: ReturnType<typeof setInterval> | undefined;

  realtime.onPresence((userId, isOnline) => {
    if (isOnline) connected.add(userId);
    else connected.delete(userId);

    if (connected.size && !heartbeat) {
      heartbeat = setInterval(() => repository.touch([...connected], now()), HEARTBEAT_MS);
      heartbeat.unref();
    } else if (!connected.size) {
      clearInterval(heartbeat);
      heartbeat = undefined;
    }

    // Whoever closed the last tab is offline right away, not only once the window has passed.
    repository.touch([userId], isOnline ? now() : now() - ONLINE_WINDOW_MS);
    realtime.send(repository.friendIds(userId).filter(realtime.isConnected), { type: "presence", userId, isOnline });
  });
};
