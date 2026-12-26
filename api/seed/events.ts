import type { Database } from "bun:sqlite";
import { eventUrl } from "../src/contexts/media/generated/pictures.ts";
import type { Random } from "../src/contexts/media/generated/random.ts";
import { DAY, HOUR, localTime } from "./clock.ts";
import type { Friendships } from "./friendships.ts";
import { inserter } from "./insert.ts";
import { DEMO_ID, type Person } from "./people.ts";
import { slotsOf } from "./posts.ts";
import { DEMO_EVENTS, EVENT_IDEAS } from "./text/events.ts";
import { fill } from "./text/spin.ts";

const EVENTS = 90;
/** How long the API takes an event without an end to go on. */
const OPEN_ENDED_HOURS = 4;
const EVERY_OPEN_ENDED = 7;
const EVERY_CANCELLED = 12;

export interface HostedEvent {
  id: number;
  host: Person;
  startsAt: number;
  cancelledAt: number | null;
  /** Everyone who answered, without the host. */
  guests: number[];
}

export const seedEvents = (db: Database, random: Random, now: number, people: Person[], friends: Friendships): HostedEvent[] => {
  const insert = inserter(db, "events", ["id", "host_id", "title", "description", "cover_url", "place", "starts_at", "ends_at", "is_open_ended", "cancelled_at"]);
  const respond = inserter(db, "event_responses", ["event_id", "user_id", "response"]);
  const demo = people[DEMO_ID - 1];
  const demoFriends = friends.of.get(DEMO_ID)!;

  // Every idea is used in a few cities: half of the events are still to come.
  const drafts = Array.from({ length: EVENTS }, (_, i) => {
    const idea = EVENT_IDEAS[i % EVENT_IDEAS.length];
    const demoTurn = (DEMO_EVENTS as readonly string[]).indexOf(idea.title);
    const isDemo = i < EVENT_IDEAS.length && demoTurn >= 0;
    const isUpcoming = isDemo ? demoTurn < 2 : (i + Math.floor(i / EVENT_IDEAS.length)) % 2 === 0;
    const host = isDemo ? demo : people[(random.chance(0.4) ? random.pick(demoFriends) : random.int(2, people.length)) - 1];
    const days = isDemo ? [6, 24, -18][demoTurn] : isUpcoming ? Math.ceil(random.next() ** 1.5 * 70) : -Math.ceil(random.next() ** 1.4 * 200);
    const startsAt = localTime(now, days, idea.start);
    const isOpenEnded = !isDemo && i % EVERY_OPEN_ENDED === 3;
    // Never one of the demo user, who would have had to cancel it.
    const isCancelled = isUpcoming && !isDemo && i % EVERY_CANCELLED === 0;
    return { idea, host, startsAt, endsAt: startsAt + (isOpenEnded ? OPEN_ENDED_HOURS : idea.hours) * HOUR, isOpenEnded, cancelledAt: isCancelled ? Math.floor(now - DAY / 2) : null };
  }).sort((a, b) => a.startsAt - b.startsAt);

  const events = drafts.map(({ idea, host, startsAt, endsAt, isOpenEnded, cancelledAt }, index) => {
    const id = index + 1;
    const slots = slotsOf(random, host, startsAt, people, friends);
    insert(id, host.id, fill(idea.title, random, slots), fill(idea.description, random, slots), eventUrl(idea.scene, index), `${slots.place}, ${slots.city}`, startsAt, endsAt, Number(isOpenEnded), cancelledAt);

    const likely = [...friends.of.get(host.id)!.map((f) => people[f - 1]), ...people.filter((p) => p.city === host.city)].filter((p) => p !== host && p !== demo);
    const guests = random.sample([...new Set(likely)], random.int(8, 95));
    respond(id, host.id, "going");
    for (const guest of guests) respond(id, guest.id, random.chance(0.58) ? "going" : "interested");
    const isDemoGuest = host !== demo && (cancelledAt !== null || random.chance(friends.are(host.id, DEMO_ID) || host.city === demo.city ? 0.3 : 0.05));
    if (isDemoGuest) respond(id, DEMO_ID, random.chance(0.6) ? "going" : "interested");
    return { id, host, startsAt, cancelledAt, guests: [...guests.map((guest) => guest.id), ...(isDemoGuest ? [DEMO_ID] : [])] };
  });
  // Some come with their family. Worked out from the ids, so the other data stays as it was.
  db.run("UPDATE event_responses SET guests = 1 + (user_id + event_id) % 3 WHERE response = 'going' AND (user_id * 7 + event_id) % 6 = 0");
  return events;
};
