import { createHttpClient, createRealtimeClient } from "compose-typescript/network";
import { logRequests } from "../data/network/request-log.ts";
import type { ClientEvent, ServerEvent } from "rukun-contract";

/** Same origin: Vite passes /api, /media, and /ws on to the backend. */
export const http = createHttpClient({ baseUrl: "", interceptors: [logRequests] });
export const realtime = createRealtimeClient<ServerEvent, ClientEvent>({ url: "/ws" });
