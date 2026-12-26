import { mutableStateOf, type MutableState } from "compose-typescript";
import type { PersonCard, Relationship } from "rukun-contract";
import { isConnecting, relationshipAfter, type FriendAction } from "../../domain/people/friendship.ts";
import type { PeopleRepository } from "../../domain/people/people.ts";

interface Entry {
  /** What the screen shows, possibly ahead of the server. */
  shown: MutableState<Relationship>;
  /** The last answer of the server, to go back to when a change fails. */
  confirmed: Relationship;
  waiting: number;
  changedAt: number;
  queue: Promise<unknown>;
}

/** The number of requests that wait for an answer, which the badges show. */
export interface WaitingRequests {
  /** -1 when an answer is on its way, 1 when it was refused after all. */
  change(by: 1 | -1): void;
  /** The server has the answer, and knows the new number. */
  confirm(): void;
}

/** How the viewer relates to everyone seen in this session, so each place that shows a person agrees. */
export class RelationshipStore {
  private readonly entries = new Map<number, Entry>();
  /** Counts changes, to tell answers that are older than a change apart from newer ones. */
  private clock = 0;

  constructor(private readonly people: Pick<PeopleRepository, "connect" | "disconnect">, private readonly requests?: WaitingRequests) {}

  of(person: Pick<PersonCard, "id" | "relationship">): Relationship {
    return this.entry(person).shown.value;
  }

  /** Shows the result right away. Resolves to false when the server refused and the old state is back. */
  async change(person: Pick<PersonCard, "id" | "relationship">, action: FriendAction): Promise<boolean> {
    const entry = this.entry(person);
    const isAnswer = entry.shown.value === "request_received";
    if (isAnswer) this.requests?.change(-1);
    entry.shown.value = relationshipAfter(action);
    entry.changedAt = ++this.clock;
    entry.waiting++;
    // Quick clicks reach the server one by one, in the order they were made.
    const request = entry.queue.then(() => (isConnecting(action) ? this.people.connect(person.id) : this.people.disconnect(person.id)));
    entry.queue = request.catch(() => {});
    try {
      entry.confirmed = await request;
      if (isAnswer) this.requests?.confirm();
      return true;
    } catch {
      if (isAnswer) this.requests?.change(1);
      return false;
    } finally {
      entry.changedAt = ++this.clock;
      if (--entry.waiting === 0) entry.shown.value = entry.confirmed;
    }
  }

  /** Takes over what a fresh answer says, except about people who were changed after it was requested. */
  async learn<T>(request: () => Promise<T>, peopleIn: (answer: T) => PersonCard[]): Promise<T> {
    const askedAt = this.clock;
    const answer = await request();
    for (const person of peopleIn(answer)) {
      const entry = this.entry(person);
      if (entry.waiting || entry.changedAt > askedAt) continue;
      entry.confirmed = person.relationship;
      entry.shown.value = person.relationship;
    }
    return answer;
  }

  private entry(person: Pick<PersonCard, "id" | "relationship">): Entry {
    let entry = this.entries.get(person.id);
    if (!entry) {
      const { relationship } = person;
      entry = { shown: mutableStateOf(relationship), confirmed: relationship, waiting: 0, changedAt: 0, queue: Promise.resolve() };
      this.entries.set(person.id, entry);
    }
    return entry;
  }
}

/** Wraps a repository so that everyone it returns ends up in the store. */
export const learningPeople = (people: PeopleRepository, store: RelationshipStore): PeopleRepository => ({
  ...people,
  profile: (username, signal) => store.learn(() => people.profile(username, signal), (profile) => (profile ? [profile] : [])),
  friendsOf: (username, request) => store.learn(() => people.friendsOf(username, request), (page) => page.items),
  friends: (request) => store.learn(() => people.friends(request), (page) => page.items),
  suggestions: (request) => store.learn(() => people.suggestions(request), (page) => page.items),
  findByCode: (code, signal) => store.learn(() => people.findByCode(code, signal), (found) => (found.outcome === "found" ? [found.person] : [])),
  requests: (request) => store.learn(() => people.requests(request), (page) => page.items.map((r) => r.person)),
});
