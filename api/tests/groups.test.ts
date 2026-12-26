import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { createSlug } from "../src/contexts/groups/slug.ts";
import { createGroupSummarizer } from "../src/contexts/groups/summarize.ts";
import { createTestApi, type TestApi } from "./support.ts";

let api: TestApi;
beforeAll(() => { api = createTestApi(); });
afterAll(() => api.stop());

let count = 0;
const addGroup = (row: Record<string, unknown> = {}, members: Record<number, string> = {}): { id: number; slug: string } => {
  const slug = `group-${++count}-test`;
  const id = api.insert("groups", { slug, name: `Group ${count}`, cover_url: "/g.svg", category: "hobby", created_at: Date.now(), ...row });
  Object.entries(members).forEach(([user, role], i) => api.insert("group_members", { group_id: id, user_id: Number(user), role, joined_at: 1000 + i }));
  return { id, slug };
};
const input = { name: "Coffee & Tea Lovers", description: "Drinking coffee together", isPrivate: false, category: "food" };

describe("creating", () => {
  test("makes the creator an admin and gives a readable, unique address", async () => {
    const ani = api.addUser();
    const { status, body } = await api.call(ani, "POST", "/api/groups", input);
    expect(status).toBe(201);
    expect(body).toMatchObject({
      slug: "coffee-tea-lovers", name: input.name, description: input.description, isPrivate: false, category: "food",
      memberCount: 1, membership: "admin", canRead: true, friendsInGroup: [], postsPerDay: 0,
    });
    expect(body.coverUrl).toMatch(/^\/media\/generated\/group\/\d+\.svg$/);
    expect(body).not.toHaveProperty("role");
    expect((await api.call(ani, "POST", "/api/groups", input)).body.slug).toBe("coffee-tea-lovers-2");
    expect((await api.call(ani, "POST", "/api/groups", input)).body.slug).toBe("coffee-tea-lovers-3");
  });

  test("addresses survive accents, symbols, long names and reserved words", () => {
    const free = () => false;
    expect(createSlug("Café Señor", free)).toBe("cafe-senor");
    expect(createSlug("写真 !!!", free)).toBe("group");
    expect(createSlug("New", free)).toBe("new-2");
    expect(createSlug("a".repeat(80), free).length).toBe(60);
  });

  test("checks its input", async () => {
    const { status, body } = await api.call(api.addUser(), "POST", "/api/groups", { name: "ab", description: "x".repeat(2001), isPrivate: "ya" });
    expect(status).toBe(422);
    expect(body.fields).toEqual({ name: "too_short", description: "too_long", isPrivate: "invalid", category: "required" });
  });
});

describe("reading", () => {
  test("lists own groups and the rest separately, with paging and category", async () => {
    const [me, other] = [api.addUser(), api.addUser()];
    const category = `test-${me}`;
    const mine = [addGroup({ category }, { [me]: "member" }), addGroup({ category }, { [me]: "admin" })];
    const waiting = addGroup({ category, is_private: 1 }, { [me]: "requested" });
    const popular = addGroup({ category }, { [other]: "member" });
    addGroup({ category: "other" });

    const get = async (query: string) => (await api.call(me, "GET", `/api/groups?category=${category}&${query}`)).body;
    expect((await get("filter=mine")).items.map((g: any) => g.id).sort()).toEqual(mine.map((g) => g.id).sort());
    const first = await get("filter=discover&limit=1");
    expect(first.items).toMatchObject([{ id: popular.id, memberCount: 1, membership: "none" }]);
    const second = await get(`filter=discover&limit=1&cursor=${first.nextCursor}`);
    expect(second.items).toMatchObject([{ id: waiting.id, memberCount: 0, membership: "requested" }]);
    expect(second.nextCursor).toBeNull();
  });

  test("shows friends inside and how busy it is", async () => {
    const [me, friend, stranger] = [api.addUser(), api.addUser("Sahabat"), api.addUser()];
    api.befriend(me, friend);
    const group = addGroup({ created_at: Date.now() - 2 * 86_400_000 }, { [friend]: "member", [stranger]: "admin" });
    for (let i = 0; i < 3; i++) api.addPost(stranger, { group_id: group.id });
    const { body } = await api.call(me, "GET", `/api/groups/${group.slug}`);
    expect(body.friendsInGroup.map((p: any) => p.name)).toEqual(["Sahabat"]);
    expect(body.postsPerDay).toBe(1.5);
    expect((await api.call(me, "GET", "/api/groups/missing")).status).toBe(404);
  });

  test("a private group shows its card but hides its people", async () => {
    const [me, friend] = [api.addUser(), api.addUser()];
    api.befriend(me, friend);
    const { slug } = addGroup({ is_private: 1 }, { [friend]: "admin" });
    expect((await api.call(me, "GET", `/api/groups/${slug}`)).body).toMatchObject({ canRead: false, memberCount: 1, friendsInGroup: [] });
    expect((await api.call(me, "GET", `/api/groups/${slug}/members`)).status).toBe(404);
    expect((await api.call(friend, "GET", `/api/groups/${slug}/members`)).body.items).toMatchObject([{ person: { id: friend }, isAdmin: true }]);
    await api.call(me, "PUT", `/api/groups/${slug}/membership`);
    expect((await api.call(me, "GET", `/api/groups/${slug}/members`)).status).toBe(404);
  });

  test("lists admins first and leaves out requests", async () => {
    const [a, b, c] = [api.addUser(), api.addUser(), api.addUser()];
    const { slug } = addGroup({}, { [a]: "member", [b]: "admin", [c]: "requested" });
    const { body } = await api.call(c, "GET", `/api/groups/${slug}/members`);
    expect(body.items.map((m: any) => [m.person.id, m.isAdmin])).toEqual([[b, true], [a, false]]);
    expect(body.nextCursor).toBeNull();
  });

  test("lists members page by page, also when they joined at the same moment", async () => {
    const people = Array.from({ length: 7 }, () => api.addUser());
    const { id, slug } = addGroup();
    people.forEach((user_id, i) => api.insert("group_members", { group_id: id, user_id, role: i === 2 || i === 5 ? "admin" : "member", joined_at: i < 4 ? 1000 : Date.now() }));
    const seen: number[] = [];
    let cursor: string | null = "";
    while (cursor !== null) {
      const { body } = await api.call(people[0], "GET", `/api/groups/${slug}/members?limit=2&cursor=${cursor}`);
      seen.push(...body.items.map((m: any) => m.person.id));
      cursor = body.nextCursor;
    }
    expect(seen).toEqual([2, 5, 0, 1, 3, 4, 6].map((i) => people[i]));
  });

  test("the summarizer keeps the order and skips unknown ids", () => {
    const [x, y] = [addGroup(), addGroup()];
    const summarize = createGroupSummarizer(api.db);
    expect(summarize([y.id, 999_999, x.id], 1).map((g) => g.id)).toEqual([y.id, x.id]);
    expect(summarize([], 1)).toEqual([]);
  });
});

describe("membership", () => {
  const membership = (user: number, method: "PUT" | "DELETE", slug: string) => api.call(user, method, `/api/groups/${slug}/membership`);

  test("open groups take people in at once, private ones wait", async () => {
    const me = api.addUser();
    const [openGroup, closed] = [addGroup(), addGroup({ is_private: 1 })];
    expect((await membership(me, "PUT", openGroup.slug)).body).toEqual({ membership: "member" });
    expect((await membership(me, "PUT", openGroup.slug)).body).toEqual({ membership: "member" });
    expect((await membership(me, "PUT", closed.slug)).body).toEqual({ membership: "requested" });
    expect((await membership(me, "DELETE", closed.slug)).body).toEqual({ membership: "none" });
    expect((await membership(me, "DELETE", openGroup.slug)).body).toEqual({ membership: "none" });
    expect((await membership(me, "PUT", "missing")).status).toBe(404);
  });

  test("joining again does not cost an admin their role", async () => {
    const me = api.addUser();
    const { slug } = addGroup({ is_private: 1 }, { [me]: "admin" });
    expect((await membership(me, "PUT", slug)).body).toEqual({ membership: "admin" });
  });

  test("the last admin stays while others are inside", async () => {
    const [admin, member, waiting] = [api.addUser(), api.addUser(), api.addUser()];
    const { slug } = addGroup({}, { [admin]: "admin", [member]: "member", [waiting]: "requested" });
    expect((await membership(admin, "DELETE", slug)).status).toBe(403);
    expect((await membership(member, "DELETE", slug)).status).toBe(200);
    expect((await membership(admin, "DELETE", slug)).status).toBe(200);

    const shared = addGroup({}, { [admin]: "admin", [member]: "admin" });
    expect((await membership(admin, "DELETE", shared.slug)).status).toBe(200);
  });
});

describe("requests to join", () => {
  test("only admins see and answer them", async () => {
    const [admin, member, first, second] = [api.addUser(), api.addUser(), api.addUser(), api.addUser()];
    const { slug } = addGroup({ is_private: 1 }, { [admin]: "admin", [member]: "member" });
    for (const person of [first, second]) await api.call(person, "PUT", `/api/groups/${slug}/membership`);
    const path = `/api/groups/${slug}/requests`;

    const { body } = await api.call(admin, "GET", path);
    expect(body.map((r: any) => r.person.id).sort()).toEqual([first, second].sort());
    for (const outsider of [member, first]) {
      expect((await api.call(outsider, "GET", path)).status).toBe(404);
      expect((await api.call(outsider, "PUT", `${path}/${first}`)).status).toBe(404);
    }

    expect((await api.call(admin, "PUT", `${path}/${first}`)).status).toBe(200);
    expect((await api.call(admin, "DELETE", `${path}/${second}`)).status).toBe(200);
    expect((await api.call(first, "GET", `/api/groups/${slug}`)).body).toMatchObject({ membership: "member", canRead: true });
    expect((await api.call(second, "GET", `/api/groups/${slug}`)).body).toMatchObject({ membership: "none", canRead: false });
    expect((await api.call(admin, "GET", path)).body).toEqual([]);
    // Members cannot be removed through this address.
    expect((await api.call(admin, "DELETE", `${path}/${member}`)).status).toBe(404);
  });
});
