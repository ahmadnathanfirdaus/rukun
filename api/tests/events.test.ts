import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { createTestApi, type TestApi } from "./support.ts";

let api: TestApi;
beforeEach(() => { api = createTestApi(); });
afterEach(() => api.stop());

const HOUR = 3_600_000;
const at = (hours: number) => new Date(Date.now() + hours * HOUR).toISOString();
const addEvent = (host_id: number, startsIn: number, hours = 2): number => {
  const starts_at = Date.now() + startsIn * HOUR;
  return api.insert("events", { host_id, title: `Event ${startsIn}`, cover_url: "/e.svg", place: "Bandung", starts_at, ends_at: starts_at + hours * HOUR });
};
const input = () => ({ title: "Clean-up day", description: "Bring a broom", startsAt: at(24), endsAt: at(26), place: "Community hall" });

describe("lists", () => {
  test("upcoming goes by start and includes what is going on, past is newest first", async () => {
    const me = api.addUser();
    const [later, soon, running, old, older] = [48, 5, -1, -10, -20].map((h) => addEvent(me, h));
    const ids = async (query: string) => (await api.call(me, "GET", `/api/events?${query}`)).body.items.map((e: any) => e.id);
    expect(await ids("")).toEqual([running, soon, later]);
    expect(await ids("filter=past")).toEqual([old, older]);

    for (const [filter, expected] of [["upcoming", [running, soon, later]], ["past", [old, older]]] as const) {
      const seen: number[] = [];
      let cursor: string | null = "";
      while (cursor !== null) {
        const { body } = await api.call(me, "GET", `/api/events?filter=${filter}&limit=1&cursor=${cursor}`);
        seen.push(...body.items.map((e: any) => e.id));
        cursor = body.nextCursor;
      }
      expect(seen).toEqual([...expected]);
    }
  });

  test("events starting at the same time are not lost between pages", async () => {
    const me = api.addUser();
    const starts_at = Date.now() + HOUR;
    const ids = [1, 2, 3].map(() => api.insert("events", { host_id: me, title: "Same", cover_url: "", place: "x", starts_at, ends_at: starts_at + 1 }));
    const first = (await api.call(me, "GET", "/api/events?limit=2")).body;
    const second = (await api.call(me, "GET", `/api/events?limit=2&cursor=${first.nextCursor}`)).body;
    expect([...first.items, ...second.items].map((e) => e.id)).toEqual(ids);
  });

  test("mine holds hosted and answered events", async () => {
    const [me, other] = [api.addUser(), api.addUser()];
    const [hosted, answered] = [addEvent(me, 1), addEvent(other, 2)];
    addEvent(other, 3);
    await api.call(me, "PUT", `/api/events/${answered}/response`, { response: "interested" });
    const { body } = await api.call(me, "GET", "/api/events?filter=mine");
    expect(body.items.map((e: any) => e.id)).toEqual([answered, hosted]);
  });
});

describe("one event", () => {
  test("is created with the host going", async () => {
    const me = api.addUser("Ani");
    const { status, body } = await api.call(me, "POST", "/api/events", input());
    expect(status).toBe(201);
    expect(body).toMatchObject({ title: "Clean-up day", place: "Community hall", host: { id: me }, goingCount: 1, interestedCount: 0, myResponse: "going", friendsGoing: [] });
    expect(body.coverUrl).toMatch(/^\/media\/generated\/event\/\d+\.svg$/);
    expect((await api.call(me, "GET", `/api/events/${body.id}`)).body).toEqual(body);
  });

  test("needs sensible times", async () => {
    const me = api.addUser();
    const fields = async (change: Record<string, unknown>) => (await api.call(me, "POST", "/api/events", { ...input(), ...change })).body.fields;
    expect(await fields({ startsAt: at(-1) })).toEqual({ startsAt: "invalid" });
    expect(await fields({ endsAt: at(23) })).toEqual({ endsAt: "invalid" });
    expect(await fields({ startsAt: "tomorrow" })).toEqual({ startsAt: "invalid" });
    expect(await fields({ startsAt: "2090-01-01T10:00", endsAt: "2090-01-01T11:00:00Z" })).toEqual({ startsAt: "invalid" });
    expect(await fields({ title: "", place: "", startsAt: null, endsAt: undefined }))
      .toEqual({ title: "required", place: "required", startsAt: "required" });
    expect(await fields({ endsAt: "tomorrow" })).toEqual({ endsAt: "invalid" });
  });

  test("can do without an end, and is over some hours after the start", async () => {
    const me = api.addUser();
    const { body } = await api.call(me, "POST", "/api/events", { ...input(), endsAt: null });
    expect([body.endsAt, Date.parse(body.overAt) - Date.parse(body.startsAt)]).toEqual([null, 4 * HOUR]);
    const given = (await api.call(me, "POST", "/api/events", input())).body;
    expect(given.overAt).toBe(given.endsAt);
  });

  test("answers can be given, changed and withdrawn", async () => {
    const [me, host] = [api.addUser(), api.addUser()];
    const id = addEvent(host, 5);
    const respond = (response: unknown) => api.call(me, "PUT", `/api/events/${id}/response`, { response });
    expect((await respond("going")).body).toMatchObject({ id, goingCount: 1, interestedCount: 0, myResponse: "going" });
    expect((await respond("interested")).body).toMatchObject({ goingCount: 0, interestedCount: 1, myResponse: "interested" });
    expect((await respond(null)).body).toMatchObject({ goingCount: 0, interestedCount: 0, myResponse: null });
    expect((await respond("maybe")).body.fields).toEqual({ response: "invalid" });
    expect((await api.call(me, "PUT", `/api/events/${id}/response`, {})).status).toBe(422);
    expect((await api.call(me, "PUT", "/api/events/99999/response", { response: "going" })).status).toBe(404);
  });

  test("names at most six friends who are going", async () => {
    const [me, stranger] = [api.addUser(), api.addUser()];
    const id = addEvent(stranger, 5);
    const friends = Array.from({ length: 8 }, () => api.addUser());
    friends.forEach((friend, i) => {
      api.befriend(me, friend);
      api.insert("event_responses", { event_id: id, user_id: friend, response: i === 0 ? "interested" : "going" });
    });
    api.insert("event_responses", { event_id: id, user_id: stranger, response: "going" });
    const { body } = await api.call(me, "GET", `/api/events/${id}`);
    expect(body.goingCount).toBe(8);
    expect(body.friendsGoing.map((p: any) => p.id)).toEqual(friends.slice(1, 7));
  });
});

describe("cancelling", () => {
  test("is for the host only, tells everyone who answered once, and closes the answers", async () => {
    const [host, going, interested, bystander] = [api.addUser("Host"), api.addUser(), api.addUser(), api.addUser()];
    const id = addEvent(host, 5);
    for (const [user, response] of [[host, "going"], [going, "going"], [interested, "interested"]] as const) await api.call(user, "PUT", `/api/events/${id}/response`, { response });
    const cancel = (user: number) => api.call(user, "PUT", `/api/events/${id}/cancellation`);

    expect((await cancel(going)).status).toBe(403);
    expect((await api.call(going, "GET", `/api/events/${id}`)).body.isCancelled).toBe(false);
    expect((await cancel(host)).body).toMatchObject({ id, isCancelled: true, goingCount: 2 });
    expect((await cancel(host)).status).toBe(200);

    for (const [user, count] of [[host, 0], [going, 1], [interested, 1], [bystander, 0]] as const) {
      const { items } = (await api.call(user, "GET", "/api/notifications")).body;
      expect(items.length).toBe(count);
      if (count) expect(items[0]).toMatchObject({ kind: "event_cancelled", actor: { id: host }, excerpt: "Event 5", href: `/events/${id}` });
    }
    const late = await api.call(bystander, "PUT", `/api/events/${id}/response`, { response: "going" });
    expect([late.status, late.body]).toEqual([409, { error: "event_cancelled" }]);
    // Still there for everyone, marked as cancelled.
    expect((await api.call(bystander, "GET", "/api/events")).body.items).toMatchObject([{ id, isCancelled: true, goingCount: 2 }]);
    expect((await api.call(host, "PUT", "/api/events/99999/cancellation")).status).toBe(404);
  });

  test("is too late once the event is over", async () => {
    const host = api.addUser();
    expect((await api.call(host, "PUT", `/api/events/${addEvent(host, -10)}/cancellation`)).status).toBe(409);
  });
});

describe("calendar", () => {
  const calendar = (user: number, query: Record<string, string>) => api.call(user, "GET", `/api/events/calendar?${new URLSearchParams(query)}`);

  test("holds everything that starts between two moments, past or not", async () => {
    const me = api.addUser();
    const [tomorrow, yesterday] = [addEvent(me, 24), addEvent(me, -24)];
    addEvent(me, 24 * 20);
    expect((await calendar(me, { from: at(-48), to: at(48) })).body.map((e: any) => e.id)).toEqual([yesterday, tomorrow]);
  });

  test("needs a sensible stretch of time", async () => {
    const me = api.addUser();
    const fields = async (query: Record<string, string>) => (await calendar(me, query)).body.fields;
    expect(await fields({})).toEqual({ from: "required" });
    expect(await fields({ from: "2026-01-01", to: at(1) })).toEqual({ from: "invalid" });
    expect(await fields({ from: at(0) })).toEqual({ to: "required" });
    expect(await fields({ from: at(1), to: at(0) })).toEqual({ to: "invalid" });
    expect(await fields({ from: at(0), to: at(24 * 90) })).toEqual({ to: "invalid" });
  });
});

describe("guests", () => {
  test("count as going, and only come along with somebody who goes", async () => {
    const [host, guest] = [api.addUser(), api.addUser()];
    const event = (await api.call(host, "POST", "/api/events", { title: "Lunch", place: "Home", startsAt: new Date(Date.now() + 86_400_000).toISOString(), endsAt: null })).body;
    const respond = async (body: unknown) => (await api.call(guest, "PUT", `/api/events/${event.id}/response`, body));
    expect((await respond({ response: "going", guests: 3 })).body).toMatchObject({ goingCount: 5, myGuests: 3 });
    expect((await respond({ response: "going" })).body).toMatchObject({ goingCount: 2, myGuests: 0 });
    expect((await respond({ response: "interested", guests: 3 })).body).toMatchObject({ goingCount: 1, interestedCount: 1, myGuests: 0 });
    for (const guests of [-1, 10, 1.5, "2"]) expect((await respond({ response: "going", guests })).body.fields).toEqual({ guests: "invalid" });
  });
});
