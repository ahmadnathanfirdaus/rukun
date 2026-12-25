import { createHttpClient, createRealtimeClient } from "compose-typescript/network";
import type { ClientEvent, ServerEvent } from "rukun-contract";

/** Same origin: Vite passes /api, /media, and /ws on to the backend. */
export const http = createHttpClient({ baseUrl: "" });
export const realtime = createRealtimeClient<ServerEvent, ClientEvent>({ url: "/ws" });
