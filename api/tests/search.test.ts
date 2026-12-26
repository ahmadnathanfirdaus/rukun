import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { createSearchRepository, type SearchRepository } from "../src/contexts/search/repository.ts";
import { createTestApi, type TestApi } from "./support.ts";

let api: TestApi;
let repository: SearchRepository;
beforeAll(() => {
  api = createTestApi();
  repository = createSearchRepository(api.db);
});
afterAll(() => api.stop());

const idsOf = (list: { id: number }[]): number[] => list.map((x) => x.id);
const people = async (viewer: number, q: string) => idsOf((await api.call(viewer, "GET", `/api/search/people?q=${encodeURIComponent(q)}`)).body.items);
/** Follows the cursors to the end. */
const allPages = async (viewer: number, kind: "people" | "groups" | "posts", q: string, limit: number): Promise<number[]> => {
  const found: number[] = [];
  let cursor: string | null = null;
  do {
    const { body }: any = await api.call(viewer, "GET", `/api/search/${kind}?q=${encodeURIComponent(q)}&limit=${limit}${cursor ? `&cursor=${cursor}` : ""}`);
    expect(body.items.length).toBeLessThanOrEqual(limit);
    found.push(...idsOf(body.items));
    cursor = body.nextCursor;
  } while (cursor);
  return found;
};

describe("people", () => {
  test("word starts come first, and friends first among those", async () => {
    const me = api.addUser("Me");
    const inside = api.addUser("Hasantoso");
    const stranger = api.addUser("Santi Aminah");
    const friend = api.addUser("Zaki Santoso");
    const insideFriend = api.addUser("Pasanta");
    const requested = api.addUser("Santun Batubara");
    for (const f of [friend, insideFriend]) api.befriend(me, f);
    await api.call(me, "PUT", `/api/friends/${requested}`);
    expect(await people(me, " SANT ")).toEqual([friend, stranger, requested, insideFriend, inside]);
  });

  test("usernames match too, and cards carry the relationship", async () => {
    const [me, other] = [api.addUser(), api.addUser("No Hints", { username: "orange.cat" })];
    api.befriend(me, other);
    const { body } = await api.call(me, "GET", "/api/search/people?q=orange.c");
    expect(body.items).toMatchObject([{ id: other, relationship: "friends" }]);
  });

  test("wildcards are ordinary characters", async () => {
    const [me, percent, underscore, backslash] = [api.addUser(), api.addUser("Discount 50% Rina"), api.addUser("Rina_Wati"), api.addUser("Back\\Slash")];
    expect(await people(me, "%")).toEqual([percent]);
    expect(await people(me, "_")).toEqual([underscore]);
    expect(await people(me, "\\")).toEqual([backslash]);
  });

  test("pages follow the same order, also between names that only differ in case or not at all", async () => {
    const me = api.addUser("Me");
    const names = ["Kirana", "kirana", "KIRANA", "Kirana Ayu", "Adi Kirana", "Xkirana", "Bxkirana"];
    const all = api.db.transaction(() => Array.from({ length: 84 }, (_, i) => api.addUser(names[i % names.length])))();
    for (const friend of [all[0], all[5], all[11], all[33]]) api.befriend(me, friend);
    const atOnce = idsOf(repository.people("kirana", me, null, 1000));
    expect(new Set(atOnce).size).toBe(84);
    expect(atOnce.slice(0, 2)).toEqual([all[11], all[0]]);
    for (const limit of [1, 7, 50]) expect(await allPages(me, "people", "kirana", limit)).toEqual(atOnce);
  });
});

describe("groups", () => {
  test("by name, word starts first, then the largest", () => {
    const add = (name: string, members: number) => {
      const id = api.insert("groups", { slug: name, name, cover_url: "/c.svg", category: "hobby", created_at: 1 });
      for (let i = 0; i < members; i++) {
        api.db.query("INSERT INTO group_members (group_id, user_id, role, joined_at) VALUES (?, ?, 'member', 1)").run(id, api.addUser());
      }
      return id;
    };
    const [inside, small, large] = [add("Motorbikes", 3), add("Bikes of Old", 1), add("Club for Bikes", 2)];
    add("Cooking", 1);
    expect(idsOf(repository.groups("bikes", null, 10))).toEqual([large, small, inside]);
    expect(idsOf(repository.groups("bikes", null, 1))).toEqual([large]);
    expect(repository.groups("%", null, 10)).toEqual([]);
  });

  test("many groups come in pages", async () => {
    const add = (i: number) => api.insert("groups", { slug: `chess-${i}`, name: i % 3 ? `Chess ${i}` : `Prechess ${i}`, cover_url: "/c.svg", category: "hobby", created_at: 1 });
    const groups = Array.from({ length: 45 }, (_, i) => add(i));
    const expected = [...groups.filter((_, i) => i % 3), ...groups.filter((_, i) => i % 3 === 0)];
    expect(await allPages(api.addUser(), "groups", "chess", 10)).toEqual(expected);
  });
});

describe("posts", () => {
  test("only the ones the viewer may see, newest first", () => {
    const [author, friend, stranger] = [api.addUser(), api.addUser(), api.addUser()];
    api.befriend(author, friend);
    const open = api.addPost(author, { text: "Mom's rendang recipe", created_at: 1 });
    const close = api.addPost(author, { text: "RENDANG 100% beef", audience: "friends", created_at: 2 });
    const own = api.addPost(author, { text: "burnt rendang", audience: "only_me", created_at: 3 });
    const group_id = api.insert("groups", { slug: "kitchen", name: "Kitchen", cover_url: "/c.svg", category: "food", is_private: 1, created_at: 1 });
    const hidden = api.addPost(friend, { text: "secret rendang", group_id, created_at: 4 });
    expect(idsOf(repository.posts("rendang", author, null, 10))).toEqual([own, close, open]);
    expect(idsOf(repository.posts("rendang", friend, null, 10))).toEqual([hidden, close, open]);
    expect(idsOf(repository.posts("rendang", stranger, null, 10))).toEqual([open]);
    expect(idsOf(repository.posts("0%", friend, null, 10))).toEqual([close]);
  });

  test("many posts come in pages, without the hidden ones in between", async () => {
    const [author, reader] = [api.addUser(), api.addUser()];
    const posts = api.db.transaction(() => Array.from({ length: 90 }, (_, i) =>
      api.addPost(author, { text: `Durian ${i}`, audience: i % 3 ? "public" : "only_me", created_at: 10 + Math.floor(i / 7) })))();
    expect(await allPages(reader, "posts", "durian", 8)).toEqual(posts.filter((_, i) => i % 3).reverse());
  });
});

test("the overview holds the start of every kind, and its cursors continue in the list of that kind", async () => {
  const me = api.addUser("Me");
  api.db.transaction(() => {
    for (let i = 0; i < 12; i++) {
      api.addUser(`Mango ${i}`);
      api.addPost(me, { text: `mango ${i}`, created_at: i });
      api.insert("groups", { slug: `mango-${i}`, name: `Mango ${i}`, cover_url: "/c.svg", category: "hobby", created_at: 1 });
    }
  })();
  const { body } = await api.call(me, "GET", "/api/search?q=mango");
  expect([body.people, body.groups, body.posts].map((page) => page.items.length)).toEqual([5, 5, 10]);
  for (const kind of ["people", "groups", "posts"] as const) {
    const rest = await api.call(me, "GET", `/api/search/${kind}?q=mango&limit=50&cursor=${body[kind].nextCursor}`);
    expect([...idsOf(body[kind].items), ...idsOf(rest.body.items)]).toEqual(await allPages(me, kind, "mango", 50));
    expect(rest.body.nextCursor).toBeNull();
  }
});

test("the answer always has every list", async () => {
  const me = api.addUser();
  const nothing = { items: [], nextCursor: null };
  for (const q of ["", "%20%20", "tidakadayangcocok"]) {
    expect((await api.call(me, "GET", `/api/search?q=${q}`)).body).toEqual({ people: nothing, groups: nothing, posts: nothing });
    expect((await api.call(me, "GET", `/api/search/suggestions?q=${q}`)).body).toEqual({ people: [], groups: [] });
    expect((await api.call(me, "GET", `/api/search/people?q=${q}`)).body).toEqual(nothing);
  }
  expect((await api.call(me, "GET", "/api/search")).status).toBe(200);
  for (const path of ["", "/people", "/groups", "/posts"]) expect((await api.call(null, "GET", `/api/search${path}?q=a`)).status).toBe(401);
});

test("suggestions are a short list", async () => {
  const me = api.addUser();
  for (let i = 0; i < 8; i++) api.addUser(`Wulandari ${i}`);
  expect((await api.call(me, "GET", "/api/search/suggestions?q=wulan")).body.people).toHaveLength(6);
  expect(await people(me, "wulan")).toHaveLength(8);
});
