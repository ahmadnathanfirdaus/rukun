import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createFriendRepository } from "../src/contexts/friends/repository.ts";
import { createFriendService } from "../src/contexts/friends/service.ts";
import { createCardLoader } from "../src/contexts/friends/person-cards.ts";
import { openDatabase } from "../src/shared/database/open.ts";
import { createAppEvents, type AppEvent } from "../src/shared/app-events.ts";
import { createTestApi, type TestApi } from "./support.ts";

let api: TestApi;
beforeAll(() => { api = createTestApi(); });
afterAll(() => api.stop());

const usernameOf = (id: number): string =>
  api.db.query<{ username: string }, [number]>("SELECT username FROM users WHERE id = ?").get(id)!.username;
const get = async (viewer: number, path: string) => (await api.call(viewer, "GET", path)).body;
const ids = (list: { id: number }[]): number[] => list.map((x) => x.id);
const relationship = async (viewer: number, other: number) => (await get(viewer, `/api/users/${usernameOf(other)}`)).relationship;
const allPages = async (viewer: number, path: string, limit: number) => {
  const found: any[] = [];
  let cursor: string | null = null;
  do {
    const page: any = await get(viewer, `${path}?limit=${limit}${cursor ? `&cursor=${cursor}` : ""}`);
    expect(page.items.length).toBeLessThanOrEqual(limit);
    found.push(...page.items);
    cursor = page.nextCursor;
  } while (cursor);
  return found;
};

describe("a friendship", () => {
  // The id order of the two people decides how the pair is stored, so both orders are tried.
  test.each([["lower id asks", false], ["higher id asks", true]])("request, accept, and end: %s", async (_, swapped) => {
    const pair = [api.addUser(), api.addUser()];
    const [asker, asked] = swapped ? pair.reverse() : pair;

    for (let i = 0; i < 2; i++) {
      expect((await api.call(asker, "PUT", `/api/friends/${asked}`)).body).toEqual({ relationship: "request_sent" });
    }
    expect(await relationship(asker, asked)).toBe("request_sent");
    expect(await relationship(asked, asker)).toBe("request_received");
    expect((await get(asker, "/api/friends")).items).toEqual([]);

    for (let i = 0; i < 2; i++) {
      expect((await api.call(asked, "PUT", `/api/friends/${asker}`)).body).toEqual({ relationship: "friends" });
    }
    expect((await api.call(asker, "PUT", `/api/friends/${asked}`)).body).toEqual({ relationship: "friends" });
    expect(ids((await get(asker, "/api/friends")).items)).toEqual([asked]);
    expect(ids((await get(asked, "/api/friends")).items)).toEqual([asker]);

    expect((await api.call(asker, "DELETE", `/api/friends/${asked}`)).body).toEqual({ relationship: "none" });
    expect(await relationship(asked, asker)).toBe("none");
  });

  test("a request can be withdrawn or declined, and sent again", async () => {
    const [a, b] = [api.addUser(), api.addUser()];
    for (const remover of [a, b]) {
      await api.call(a, "PUT", `/api/friends/${b}`);
      expect((await api.call(remover, "DELETE", `/api/friends/${remover === a ? b : a}`)).body).toEqual({ relationship: "none" });
      expect(await get(b, "/api/friends/requests")).toEqual({ items: [], nextCursor: null });
    }
    expect((await api.call(b, "PUT", `/api/friends/${a}`)).body).toEqual({ relationship: "request_sent" });
  });

  test("not with yourself, nobody, or as a visitor", async () => {
    const a = api.addUser();
    for (const method of ["PUT", "DELETE"]) {
      expect((await api.call(a, method, `/api/friends/${a}`)).status).toBe(422);
      expect((await api.call(a, method, "/api/friends/999999")).status).toBe(404);
      expect((await api.call(a, method, "/api/friends/abc")).status).toBe(404);
      expect((await api.call(null, method, `/api/friends/${a}`)).status).toBe(401);
    }
  });

  test("tells other contexts once per change", () => {
    const [a, b] = [api.addUser(), api.addUser()];
    const heard: AppEvent[] = [];
    const events = createAppEvents();
    for (const type of ["friend.requested", "friend.accepted", "friend.removed"] as const) events.on(type, (e) => heard.push(e));
    const service = createFriendService({ repository: createFriendRepository(api.db), loadCards: createCardLoader(api.db, Date.now), events, now: Date.now });
    service.disconnect(a, b);
    service.connect(a, b);
    service.connect(a, b);
    service.connect(b, a);
    service.connect(b, a);
    service.disconnect(a, b);
    service.disconnect(a, b);
    expect(heard).toEqual([
      { type: "friend.requested", actorId: a, userId: b },
      { type: "friend.accepted", actorId: b, userId: a },
      { type: "friend.removed", actorId: a, userId: b },
    ]);
  });
});

describe("lists", () => {
  test("requests: only incoming ones, newest first", async () => {
    const me = api.addUser();
    const [old, recent, asked] = [api.addUser(), api.addUser(), api.addUser()];
    const request = (from: number, to: number, created_at: number) =>
      api.insert("friendships", { user_a: Math.min(from, to), user_b: Math.max(from, to), requested_by: from, created_at });
    request(old, me, 1000);
    request(recent, me, 2000);
    request(me, asked, 3000);
    const { items } = await get(me, "/api/friends/requests");
    expect(items.map((r: any) => [r.person.id, r.person.relationship, r.sentAt])).toEqual([
      [recent, "request_received", "1970-01-01T00:00:02.000Z"],
      [old, "request_received", "1970-01-01T00:00:01.000Z"],
    ]);
  });

  test("many requests come in pages, and the badge counts all of them", async () => {
    const me = api.addUser();
    // Friends and own requests lie in between, and several requests arrived in the same moment.
    const senders = api.db.transaction(() => Array.from({ length: 95 }, (_, i) => {
      const [sender, friend, asked] = [api.addUser(), api.addUser(), api.addUser()];
      api.befriend(me, friend);
      const request = (from: number, to: number) =>
        api.insert("friendships", { user_a: Math.min(from, to), user_b: Math.max(from, to), requested_by: from, created_at: 1000 + Math.floor(i / 10) });
      request(me, asked);
      request(sender, me);
      return sender;
    }))();
    const found = await allPages(me, "/api/friends/requests", 20);
    expect(found.map((r) => r.person.id)).toEqual([...senders].reverse());
    expect((await get(me, "/api/friends/requests")).items).toHaveLength(20);
    expect((await get(me, "/api/counts")).friendRequests).toBe(95);

    // An answer on the first page neither repeats nor skips anyone on the second.
    const first = await get(me, "/api/friends/requests?limit=10");
    await api.call(me, "PUT", `/api/friends/${first.items[0].person.id}`);
    await api.call(me, "DELETE", `/api/friends/${first.items[9].person.id}`);
    const second = await get(me, `/api/friends/requests?limit=10&cursor=${first.nextCursor}`);
    expect(second.items.map((r: any) => r.person.id)).toEqual(found.slice(10, 20).map((r) => r.person.id));
    expect((await get(me, "/api/counts")).friendRequests).toBe(93);
  });

  test("requests are read from their index, without looking at friends or sorting", () => {
    const plan = api.db.query<{ detail: string }, []>(`
      EXPLAIN QUERY PLAN SELECT requested_by FROM friendships
      WHERE receiver_id = 1 AND accepted_at IS NULL AND (created_at, requested_by) < (9, 9) ORDER BY created_at DESC, requested_by DESC LIMIT 21
    `).all().map((step) => step.detail);
    expect(plan).toEqual([expect.stringContaining("USING INDEX friendships_waiting (receiver_id=?")]);
  });

  test("an existing database keeps its requests", () => {
    const folder = mkdtempSync(join(tmpdir(), "rukun-requests-"));
    try {
      const path = join(folder, "rukun.db");
      const old = openDatabase(path, "0003_media_waveform.sql");
      for (const id of [1, 2, 3]) {
        old.run("INSERT INTO users (id, username, email, password_hash, name, avatar_url, cover_url, created_at) VALUES (?, ?, ?, '-', 'A', '/a', '/c', 1)", [id, `u${id}`, `${id}@b.c`]);
      }
      old.run("INSERT INTO friendships VALUES (1, 2, 1, 5, NULL), (2, 3, 3, 6, NULL), (1, 3, 1, 7, 8)");
      old.close();
      const db = openDatabase(path);
      expect(createFriendRepository(db).incomingRequests(2, null, 10)).toEqual([{ id: 3, rank: 6 }, { id: 1, rank: 5 }]);
      expect(createFriendRepository(db).incomingRequests(3, null, 10)).toEqual([]);
      db.close();
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });

  test("friends can be paged and filtered, with LIKE wildcards taken literally", async () => {
    const me = api.addUser();
    const friends = Array.from({ length: 7 }, (_, i) => api.addUser(i === 3 ? "Hundred 100% Real" : undefined));
    for (const f of friends) api.befriend(me, f);
    api.db.query("UPDATE friendships SET accepted_at = 5 WHERE user_a = ? OR user_b = ?").run(me, me);
    expect(ids(await allPages(me, "/api/friends", 3))).toEqual([...friends].reverse());
    expect(ids((await get(me, "/api/friends?query=%25")).items)).toEqual([friends[3]]);
    expect(ids((await get(me, "/api/friends?query=HUNDRED")).items)).toEqual([friends[3]]);
    expect(ids((await get(me, "/api/friends?query=_")).items)).toEqual([]);
    expect(ids((await get(me, `/api/friends?query=${usernameOf(friends[5])}`)).items)).toEqual([friends[5]]);
  });

  test("someone else's friends are shown as the viewer knows them", async () => {
    const [me, owner, common, stranger, pending] = Array.from({ length: 5 }, () => api.addUser());
    for (const f of [me, common, stranger, pending]) api.befriend(owner, f);
    api.befriend(me, common);
    await api.call(me, "PUT", `/api/friends/${pending}`);
    const { items } = await get(me, `/api/users/${usernameOf(owner)}/friends`);
    expect(Object.fromEntries(items.map((p: any) => [p.id, [p.relationship, p.mutualFriendCount]]))).toEqual({
      [me]: ["self", 0], [common]: ["friends", 1], [stranger]: ["none", 1], [pending]: ["request_sent", 1],
    });
    expect((await api.call(me, "GET", "/api/users/not.there/friends")).status).toBe(404);
  });

  test("online: active friends first, at most 30", async () => {
    const me = api.addUser();
    const [away, active] = [api.addUser("Away", { last_seen_at: 1000 }), api.addUser("Active", { last_seen_at: Date.now() })];
    api.addUser("Not A Friend", { last_seen_at: Date.now() });
    for (const f of [away, active]) api.befriend(me, f);
    expect((await get(me, "/api/friends/online")).map((p: any) => [p.id, p.isOnline])).toEqual([[active, true], [away, false]]);
    for (let i = 0; i < 30; i++) api.befriend(me, api.addUser());
    expect(await get(me, "/api/friends/online")).toHaveLength(30);
  });

  test("cards carry at most three avatars of mutual friends", async () => {
    const [me, other] = [api.addUser(), api.addUser()];
    for (let i = 0; i < 5; i++) {
      const common = api.addUser(undefined, { avatar_url: `/common-${i}.svg` });
      api.befriend(me, common);
      api.befriend(common, other);
    }
    api.befriend(other, api.addUser());
    const unknown = 999_999;
    expect(createCardLoader(api.db, Date.now)([unknown, other], me)).toMatchObject([
      { id: other, mutualFriendCount: 5, mutualAvatars: ["/common-0.svg", "/common-1.svg", "/common-2.svg"] },
    ]);
    expect(createCardLoader(api.db, Date.now)([], me)).toEqual([]);
  });
});

describe("suggestions", () => {
  test("mutual friends first, then the same city, without anyone already asked", async () => {
    const me = api.addUser("Me", { city: "Test City" });
    const [f1, f2, two, one, oneNearby, neighbour, far, sent, received] = Array.from({ length: 9 }, () => api.addUser());
    api.db.query("UPDATE users SET city = 'test city' WHERE id IN (?, ?, ?, ?)").run(oneNearby, neighbour, sent, f1);
    for (const f of [f1, f2]) api.befriend(me, f);
    for (const [a, b] of [[f1, two], [f2, two], [f1, one], [f2, oneNearby], [f1, sent], [f1, received]]) api.befriend(a, b);
    await api.call(me, "PUT", `/api/friends/${sent}`);
    await api.call(received, "PUT", `/api/friends/${me}`);

    const found = await allPages(me, "/api/friends/suggestions", 2);
    expect(ids(found)).toEqual([two, oneNearby, one, neighbour]);
    expect(found.map((p) => p.mutualFriendCount)).toEqual([2, 1, 1, 0]);
    expect(ids(found)).not.toContain(far);
  });

  test("many people with the same number of mutual friends each come once", async () => {
    const [me, friend] = [api.addUser(), api.addUser()];
    api.befriend(me, friend);
    const others = Array.from({ length: 70 }, () => api.addUser());
    for (const other of others) api.befriend(friend, other);
    expect(ids(await allPages(me, "/api/friends/suggestions", 20))).toEqual([...others].reverse());
  });

  test("someone new without a city gets an empty list", async () => {
    expect(await get(api.addUser(), "/api/friends/suggestions")).toEqual({ items: [], nextCursor: null });
  });

  test("stays fast with 600 people and 15,000 friendships", async () => {
    const big = createTestApi();
    const people = big.db.transaction(() => {
      const list = Array.from({ length: 600 }, (_, i) => big.addUser(`Person ${i}`, { city: `City ${i % 12}` }));
      for (let step = 1; step <= 25; step++) list.forEach((id, i) => big.befriend(id, list[(i + step * 7) % 600]));
      return list;
    })();
    expect(big.db.query<{ n: number }, []>("SELECT count(*) AS n FROM friendships").get()!.n).toBe(15_000);
    for (const path of ["/api/friends/suggestions?limit=50", "/api/friends?limit=50", "/api/search/people?q=person&limit=50"]) {
      await big.call(people[0], "GET", path);
      const start = performance.now();
      const { status, body } = await big.call(people[1], "GET", path);
      const time = performance.now() - start;
      expect(status).toBe(200);
      expect(body.items).toHaveLength(50);
      expect(time).toBeLessThan(150);
    }
    big.stop();
  });
});
