import type { Database } from "bun:sqlite";
import type { EventDetail, EventResponse, EventSummary, Page } from "rukun-contract";
import type { AppEvents } from "../../shared/app-events.ts";
import { toPage, type Cursor } from "../../shared/http/cursor.ts";
import { Conflict, Forbidden, NotFound, ValidationFailed } from "../../shared/http/errors.ts";
import { loadPeople } from "../../shared/people.ts";
import { createReader } from "../../shared/validation.ts";
import type { EventRepository, EventRow } from "./repository.ts";

const MAX_FRIENDS = 6;
const MAX_GUESTS = 9;
const COVERS = 1000;
/** Time to fill in the form for something that starts right now. */
const START_GRACE_MS = 5 * 60 * 1000;
/** How long an event without an end is taken to go on. */
const OPEN_ENDED_MS = 4 * 60 * 60 * 1000;
/** One month as a calendar shows it, in any time zone. */
const MAX_CALENDAR_MS = 62 * 24 * 60 * 60 * 1000;
const MAX_IN_CALENDAR = 300;
/** The zone is required; without it the server would have to guess which hour is meant. */
const ISO_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

export type EventFilter = "upcoming" | "mine" | "past";

interface Dependencies {
  db: Database;
  repository: EventRepository;
  events: AppEvents;
  now: () => number;
}

const toSummary = (row: EventRow): EventSummary => ({
  id: row.id, title: row.title, coverUrl: row.coverUrl, place: row.place,
  startsAt: new Date(row.startsAt).toISOString(),
  goingCount: row.goingCount, interestedCount: row.interestedCount, myResponse: row.myResponse, myGuests: row.myGuests,
  isCancelled: row.cancelledAt !== null,
});

const parseTime = (text: string): number => (ISO_TIME.test(text) ? Date.parse(text) : NaN);

export const createEventService = ({ db, repository, events, now }: Dependencies) => {
  const require = (viewerId: number, id: number): EventRow => {
    const row = repository.find(viewerId, id);
    if (!row) throw new NotFound();
    return row;
  };
  const find = (viewerId: number, id: number): EventDetail => {
    const row = require(viewerId, id);
    const friendIds = repository.friendsGoing(viewerId, id, MAX_FRIENDS);
    const people = loadPeople(db, [row.hostId, ...friendIds]);
    return {
      ...toSummary(row),
      description: row.description,
      endsAt: row.isOpenEnded ? null : new Date(row.endsAt).toISOString(),
      overAt: new Date(row.endsAt).toISOString(),
      host: people.get(row.hostId)!,
      friendsGoing: friendIds.map((friendId) => people.get(friendId)!),
    };
  };

  return {
    find,
    list: (viewerId: number, filter: EventFilter, cursor: Cursor | null, limit: number): Page<EventSummary> => {
      const rows = filter === "mine"
        ? repository.mine(viewerId, cursor, limit + 1)
        : repository[filter](viewerId, now(), cursor, limit + 1);
      return toPage(rows, limit, (r) => ({ at: r.startsAt, id: r.id }), (visible) => visible.map(toSummary));
    },
    /** What a calendar shows of a stretch of time, given as moments. */
    calendar: (viewerId: number, from: string | null, to: string | null): EventSummary[] => {
      const [start, end] = [parseTime(from ?? ""), parseTime(to ?? "")];
      if (Number.isNaN(start)) throw new ValidationFailed({ from: from ? "invalid" : "required" });
      if (Number.isNaN(end)) throw new ValidationFailed({ to: to ? "invalid" : "required" });
      if (end <= start || end - start > MAX_CALENDAR_MS) throw new ValidationFailed({ to: "invalid" });
      return repository.between(viewerId, start, end, MAX_IN_CALENDAR).map(toSummary);
    },
    /** The host is counted as going from the start. The end can be left out. */
    create: (viewerId: number, body: Record<string, unknown>): EventDetail => {
      const input = createReader(body);
      const time = (field: "startsAt" | "endsAt", optional = false): number => {
        const text = input.text(field, { max: 40, optional });
        const value = parseTime(text);
        if (text && Number.isNaN(value)) input.fail(field, "invalid");
        return value;
      };
      const title = input.text("title", { max: 120, min: 3 });
      const description = input.text("description", { max: 5000, optional: true });
      const place = input.text("place", { max: 200 });
      const startsAt = time("startsAt");
      const givenEnd = time("endsAt", true);
      const isOpenEnded = body.endsAt == null || body.endsAt === "";
      const endsAt = isOpenEnded ? startsAt + OPEN_ENDED_MS : givenEnd;
      if (startsAt < now() - START_GRACE_MS) input.fail("startsAt", "invalid");
      if (endsAt <= startsAt) input.fail("endsAt", "invalid");
      input.done();

      const coverUrl = `/media/generated/event/${Bun.hash.crc32(`${title}${startsAt}`) % COVERS}.svg`;
      const id = repository.create({ hostId: viewerId, title, description, place, startsAt, endsAt, isOpenEnded: Number(isOpenEnded), coverUrl });
      repository.respond(viewerId, id, "going");
      return find(viewerId, id);
    },
    respond: (viewerId: number, id: number, body: Record<string, unknown>): EventSummary => {
      if (require(viewerId, id).cancelledAt !== null) throw new Conflict({ error: "event_cancelled" });
      const input = createReader(body);
      const response: EventResponse = input.optionalOneOf("response", ["going", "interested"]);
      if (!input.has("response")) input.fail("response", "required");
      const guests = body.guests ?? 0;
      if (!Number.isInteger(guests) || (guests as number) < 0 || (guests as number) > MAX_GUESTS) input.fail("guests", "invalid");
      input.done();
      // Only people who come can bring somebody.
      repository.respond(viewerId, id, response, response === "going" ? (guests as number) : 0);
      return toSummary(require(viewerId, id));
    },
    /** Only for the host, and for good. Doing it again changes nothing, so nobody hears about it twice. */
    cancel: (viewerId: number, id: number): EventDetail => {
      const row = require(viewerId, id);
      if (row.hostId !== viewerId) throw new Forbidden();
      if (row.cancelledAt === null) {
        if (row.endsAt < now()) throw new Conflict({ error: "event_over" });
        repository.cancel(id, now());
        events.emit({ type: "event.cancelled", actorId: viewerId, eventId: id, userIds: repository.answeredBy(id) });
      }
      return find(viewerId, id);
    },
  };
};
export type EventService = ReturnType<typeof createEventService>;
