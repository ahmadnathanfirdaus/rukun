import type { Database } from "bun:sqlite";
import type { Config } from "./config.ts";
import { createAccountsModule } from "./contexts/accounts/module.ts";
import { createSessions, readSessionCookie } from "./contexts/accounts/sessions.ts";
import { createCommentsModule } from "./contexts/comments/module.ts";
import { createEventsModule } from "./contexts/events/module.ts";
import { createFriendsModule } from "./contexts/friends/module.ts";
import { createGroupCareModule } from "./contexts/group-care/module.ts";
import { createGroupsModule } from "./contexts/groups/module.ts";
import { createGroupSummarizer } from "./contexts/groups/summarize.ts";
import { createMarketplaceModule } from "./contexts/marketplace/module.ts";
import { createMediaModule } from "./contexts/media/module.ts";
import { createMessagesModule } from "./contexts/messages/module.ts";
import { createNotificationsModule } from "./contexts/notifications/module.ts";
import { createPostHydrator } from "./contexts/posts/hydrate.ts";
import { createPostsModule } from "./contexts/posts/module.ts";
import { createPushModule } from "./contexts/push/module.ts";
import { sendToPushService, type PushTransport } from "./contexts/push/transport.ts";
import { createReactionsModule } from "./contexts/reactions/module.ts";
import { createSearchModule } from "./contexts/search/module.ts";
import { createStoriesModule } from "./contexts/stories/module.ts";
import { createAppEvents } from "./shared/app-events.ts";
import { answerJson, isForeign, open, toBunRoutes, type Routes } from "./shared/http/endpoint.ts";
import type { Dependencies } from "./shared/module.ts";
import { createRealtimeHub, type SocketData } from "./shared/realtime/hub.ts";

/** Room for the form around a picture. */
const BODY_MARGIN_BYTES = 2 * 1024 * 1024;
const ACTIVITY_INTERVAL_MS = 60_000;

/** Wires every context together and starts listening. Tests pass their own `sendPush`. */
export const startServer = (db: Database, config: Config, now: () => number = Date.now, sendPush: PushTransport = sendToPushService) => {
  const sessions = createSessions(db, now);
  const realtime = createRealtimeHub();
  const deps: Dependencies = {
    db, config, now, realtime, sendPush,
    events: createAppEvents(),
    hydratePosts: createPostHydrator(db),
    summarizeGroups: createGroupSummarizer(db),
  };

  /** Also remembers that this person is active, at most once a minute. */
  const viewerOf = (request: Request): number | null => {
    const token = readSessionCookie(request);
    const userId = token ? sessions.userOf(token) : null;
    if (userId) db.query("UPDATE users SET last_seen_at = $now WHERE id = $id AND last_seen_at < $now - $gap").run({ now: now(), id: userId, gap: ACTIVITY_INTERVAL_MS });
    return userId;
  };

  const health: Routes = { "GET /health": open(() => ({ status: "ok" })) };
  const modules = [
    createAccountsModule, createFriendsModule, createSearchModule, createPostsModule, createCommentsModule, createReactionsModule,
    createStoriesModule, createMediaModule, createMessagesModule, createNotificationsModule, createGroupsModule, createGroupCareModule, createEventsModule,
    createMarketplaceModule, createPushModule,
  ];

  return Bun.serve<SocketData>({
    port: config.port,
    // Seconds of silence. The default of 10 is short for a phone with a weak signal.
    idleTimeout: 30,
    // The largest bodies are pictures in a form and parts of an upload. The media context checks the exact sizes.
    maxRequestBodySize: Math.max(config.uploads.maxBytes.image, config.uploads.chunkBytes) + BODY_MARGIN_BYTES,
    routes: toBunRoutes([health, ...modules.map((create) => create(deps))], viewerOf, config.trustProxy) as Bun.Serve.Routes<SocketData, string>,
    fetch: (request, server) => {
      if (new URL(request.url).pathname === "/ws") {
        // Browsers let every page open a socket to any address, and cookies go along from other sites under the same domain.
        if (isForeign(request)) return answerJson({ error: "forbidden" }, { status: 403 });
        const userId = viewerOf(request);
        if (!userId) return answerJson({ error: "unauthorized" }, { status: 401 });
        if (server.upgrade(request, { data: { userId } })) return undefined;
      }
      return answerJson({ error: "not_found" }, { status: 404 });
    },
    websocket: realtime.handler,
  });
};
