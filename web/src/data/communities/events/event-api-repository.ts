import type { HttpClient } from "compose-typescript/network";
import type { EventDetail, EventSummary, Page } from "rukun-contract";
import type { EventRepository } from "../../../domain/communities/events/event.ts";
import { nullWhenMissing, toSaveResult } from "../requests.ts";

export const createEventApiRepository = (http: HttpClient): EventRepository => ({
  list: (filter, cursor, signal, limit) => http.get<Page<EventSummary>>("/api/events", { query: { filter, cursor, limit }, signal }),
  find: (id, signal) => nullWhenMissing(http.get<EventDetail>(`/api/events/${id}`, { signal })),
  between: (from, to, signal) =>
    http.get<EventSummary[]>("/api/events/calendar", { query: { from: from.toISOString(), to: to.toISOString() }, signal }),
  respond: (id, response, guests = 0) => http.put<EventSummary>(`/api/events/${id}/response`, { response, guests }),
  create: (event) => toSaveResult(http.post<EventDetail>("/api/events", event)),
  cancel: (id) => http.put<EventDetail>(`/api/events/${id}/cancellation`, {}),
});
