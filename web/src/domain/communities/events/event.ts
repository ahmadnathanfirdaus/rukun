import type { EventDetail, EventResponse, EventSummary, NewEvent, Page } from "rukun-contract";
import { MIN_NAME, checkText, type FieldErrors, type SaveResult } from "../save-result.ts";

export const EVENT_FILTERS = ["upcoming", "mine", "past"] as const;
export type EventFilter = (typeof EVENT_FILTERS)[number];
/** The most people somebody can bring along. */
export const MAX_GUESTS = 9;
/** The most days that can be looked at together. */
export const MAX_DAYS = 60;
export const EVENT_LIMITS = { title: 120, place: 200, description: 5000 };

export interface EventRepository {
  list(filter: EventFilter, cursor: string | null, signal?: AbortSignal, limit?: number): Promise<Page<EventSummary>>;
  /** null when the event does not exist. */
  find(id: number, signal?: AbortSignal): Promise<EventDetail | null>;
  /** Everything that starts between two moments, the earliest first. */
  between(from: Date, to: Date, signal?: AbortSignal): Promise<EventSummary[]>;
  /** `guests` come along with somebody who is going. */
  respond(id: number, response: EventResponse, guests?: number): Promise<EventSummary>;
  create(event: NewEvent): Promise<SaveResult<EventDetail>>;
  /** For good, and only for the host. */
  cancel(id: number): Promise<EventDetail>;
}

export const parseEventFilter = (value: string | null): EventFilter => EVENT_FILTERS.find((f) => f === value) ?? "upcoming";

/** The event after the viewer answers, with both counts adjusted. Guests count as people who are going. */
export const withResponse = <E extends EventSummary>(event: E, response: EventResponse, guests = 0): E => {
  const myGuests = response === "going" ? guests : 0;
  const change = (kind: EventResponse) => Number(response === kind) - Number(event.myResponse === kind);
  return {
    ...event,
    myResponse: response,
    myGuests,
    goingCount: event.goingCount + change("going") + myGuests - event.myGuests,
    interestedCount: event.interestedCount + change("interested"),
  };
};

/** Nobody can answer an event that is over or called off. */
export const canAnswer = (event: EventDetail, now: number): boolean => !event.isCancelled && Date.parse(event.overAt) > now;

/** What the clock of the viewer shows: "2026-12-26T19:30". */
export type ClockTime = `${number}-${number}-${number}T${number}:${number}`;
export interface EventDraft {
  title: string;
  description: string;
  place: string;
  startsAt: ClockTime | null;
  /** The host said when it ends. Otherwise `endsAt` does not count. */
  hasEnd: boolean;
  endsAt: ClockTime | null;
}

export const validateEventDraft = (draft: EventDraft, now: number): FieldErrors => {
  const errors = checkText({ title: draft.title, place: draft.place }, EVENT_LIMITS, { title: MIN_NAME });
  if (draft.description.trim().length > EVENT_LIMITS.description) errors.description = "too_long";
  if (!draft.startsAt) errors.startsAt = "required";
  else if (Date.parse(draft.startsAt) < now) errors.startsAt = "invalid";
  if (draft.hasEnd && !draft.endsAt) errors.endsAt = "required";
  else if (draft.hasEnd && draft.startsAt && draft.endsAt! <= draft.startsAt) errors.endsAt = "invalid";
  return errors;
};

/** Text without a time zone counts as the time of this device. */
const toIso = (time: ClockTime): string => new Date(time).toISOString();
/** Only for drafts that passed validateEventDraft(). */
export const toNewEvent = (draft: EventDraft): NewEvent => ({
  title: draft.title.trim(),
  description: draft.description.trim(),
  place: draft.place.trim(),
  startsAt: toIso(draft.startsAt!),
  endsAt: draft.hasEnd ? toIso(draft.endsAt!) : null,
});
