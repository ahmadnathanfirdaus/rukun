import type { Database } from "bun:sqlite";
import type { GroupSummary, Post } from "rukun-contract";
import type { Config } from "../config.ts";
import type { PushTransport } from "../contexts/push/transport.ts";
import type { AppEvents } from "./app-events.ts";
import type { Routes } from "./http/endpoint.ts";
import type { RealtimeHub } from "./realtime/hub.ts";

/** What every context receives. */
export interface Dependencies {
  db: Database;
  config: Config;
  events: AppEvents;
  realtime: RealtimeHub;
  now: () => number;
  /** The only way out to push services. */
  sendPush: PushTransport;
  /**
   * Builds full posts for ids the viewer may see, in the given order; hidden or missing ids are left out.
   * Provided by the posts context, used by every list of posts.
   */
  hydratePosts: (ids: number[], viewerId: number) => Post[];
  /** Group cards in the given order. Provided by the groups context, used by search. */
  summarizeGroups: (ids: number[], viewerId: number) => GroupSummary[];
}
/** Every context exports one of these from its module.ts. */
export type CreateModule = (deps: Dependencies) => Routes;
