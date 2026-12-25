import type { Database } from "bun:sqlite";
import type { Random } from "../src/contexts/media/generated/random.ts";
import { DAY, HOUR, recently } from "./clock.ts";
import { inserter } from "./insert.ts";
import { DEMO_ID, type Person } from "./people.ts";

const FRIENDSHIPS = 15_000;
const DEMO_FRIENDS = 180;
const DEMO_INCOMING = 12;
const DEMO_OUTGOING = 4;
const PENDING = 700;

export interface FriendRequestNote {
  from: number;
  to: number;
  at: number;
}
export interface Friendships {
  /** Friend ids per person id. */
  of: Map<number, number[]>;
  are: (a: number, b: number) => boolean;
  /** Requests still waiting for an answer, and requests that were accepted not long ago. */
  waiting: FriendRequestNote[];
  accepted: FriendRequestNote[];
}

/** How likely two people know each other: the same workplace, class, city or hometown brings them together. */
const closeness = (a: Person, b: Person): number => {
  const years = Math.abs(a.age - b.age);
  return (0.012
    + (a.city === b.city ? 0.16 / (1 + years / 14) : 0)
    + (a.highSchool === b.highSchool && years <= 3 ? 0.9 : 0)
    + (a.university && a.university === b.university && years <= 4 ? 0.45 : 0)
    + (a.employer && a.employer === b.employer ? 1.1 : 0)
    + (a.hometown === b.hometown ? 0.07 : 0)) * a.sociability * b.sociability;
};

export const seedFriendships = (db: Database, random: Random, now: number, people: Person[]): Friendships => {
  const insert = inserter(db, "friendships", ["user_a", "user_b", "requested_by", "created_at", "accepted_at"]);

  // Drawing pairs by weight without repeats: the smallest values of -ln(u) / weight win.
  const pairs: { a: Person; b: Person; order: number }[] = [];
  for (const [i, a] of people.entries()) for (const b of people.slice(i + 1)) pairs.push({ a, b, order: -Math.log(1 - random.next()) / closeness(a, b) });
  pairs.sort((x, y) => x.order - y.order);
  const [withDemo, others] = [pairs.filter((p) => p.a.id === DEMO_ID), pairs.filter((p) => p.a.id !== DEMO_ID)];
  // Birthday guests of the demo user come first; see people.ts.
  withDemo.sort((x, y) => Number(y.b.id % 100 === 7 && y.b.id < 400) - Number(x.b.id % 100 === 7 && x.b.id < 400));

  const of = new Map(people.map((p) => [p.id, [] as number[]]));
  const waiting: FriendRequestNote[] = [];
  const accepted: FriendRequestNote[] = [];

  const befriend = ({ a, b }: { a: Person; b: Person }, at: number, by = random.pick([a, b])): void => {
    insert(a.id, b.id, by.id, Math.max(at - random.int(HOUR, 3 * DAY), a.joinedAt, b.joinedAt), at);
    of.get(a.id)!.push(b.id);
    of.get(b.id)!.push(a.id);
    accepted.push({ from: by.id, to: by === a ? b.id : a.id, at });
  };
  const since = (a: Person, b: Person) => Math.floor(random.between(Math.max(a.joinedAt, b.joinedAt) + DAY, now - 4 * DAY));
  const ask = (from: Person, to: Person, at: number): void => {
    insert(Math.min(from.id, to.id), Math.max(from.id, to.id), from.id, at, null);
    waiting.push({ from: from.id, to: to.id, at });
  };

  withDemo.slice(0, DEMO_FRIENDS).forEach((pair, i) => (i >= DEMO_FRIENDS - 3 ? befriend(pair, recently(random, now, 3 * DAY, 1.2), pair.a) : befriend(pair, since(pair.a, pair.b))));
  for (const pair of others.slice(0, FRIENDSHIPS - DEMO_FRIENDS)) befriend(pair, since(pair.a, pair.b));

  const strangers = withDemo.slice(DEMO_FRIENDS, DEMO_FRIENDS + DEMO_INCOMING + DEMO_OUTGOING);
  strangers.forEach(({ a, b }, i) => (i < DEMO_INCOMING ? ask(b, a, recently(random, now, i < 5 ? 2 * DAY : 25 * DAY, 1.3)) : ask(a, b, recently(random, now, 20 * DAY, 1))));
  for (const { a, b } of others.slice(FRIENDSHIPS - DEMO_FRIENDS, FRIENDSHIPS - DEMO_FRIENDS + PENDING)) {
    const [from, to] = random.shuffle([a, b]);
    ask(from, to, recently(random, now, 60 * DAY, 1.6));
  }

  const sets = new Map([...of].map(([id, friends]) => [id, new Set(friends)]));
  return { of, waiting, accepted, are: (a, b) => sets.get(a)!.has(b) };
};
