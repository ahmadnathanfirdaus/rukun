import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { createTestApi, type TestApi } from "./support.ts";

let api: TestApi;
beforeAll(() => { api = createTestApi(); });
afterAll(() => api.stop());

let count = 0;
const addGroup = (members: Record<number, string>, row: Record<string, unknown> = {}): { id: number; slug: string } => {
  const slug = `care-${++count}`;
  const id = api.insert("groups", { slug, name: `Group ${count}`, cover_url: "/g.svg", category: "hobby", created_at: 1, ...row });
  Object.entries(members).forEach(([user, role], i) => api.insert("group_members", { group_id: id, user_id: Number(user), role, joined_at: 1000 + i }));
  return { id, slug };
};

describe("only admins", () => {
  test("can open anything here, and nobody else learns that it exists", async () => {
    const [admin, member, waiting, stranger] = [api.addUser(), api.addUser(), api.addUser(), api.addUser()];
    const { id, slug } = addGroup({ [admin]: "admin", [member]: "member", [waiting]: "requested" });
    const post = api.addPost(member, { group_id: id });
    await api.call(waiting, "POST", `/api/posts/${post}/reports`, { reason: "spam" });
    const report = (await api.call(admin, "GET", `/api/groups/${slug}/reports`)).body.items[0];
    const calls: [method: string, path: string, body?: unknown][] = [
      ["PATCH", "", { name: "Taken over" }], ["GET", "/managed-members"], ["PATCH", `/managed-members?ids=${member}`, { isAdmin: true }],
      ["DELETE", `/managed-members?ids=${admin}`], ["GET", "/reports"], ["GET", "/reports/count"], ["PUT", `/reports/${report.id}`, { decision: "removed" }], ["GET", "/log"],
    ];
    for (const person of [member, waiting, stranger]) {
      for (const [method, path, body] of calls) expect((await api.call(person, method, `/api/groups/${slug}${path}`, body)).status, `${method} ${path}`).toBe(404);
    }
    expect((await api.call(null, "GET", `/api/groups/${slug}/log`)).status).toBe(401);
    // An admin of another group is a stranger here.
    const other = addGroup({ [stranger]: "admin" });
    expect((await api.call(stranger, "PUT", `/api/groups/${other.slug}/reports/${report.id}`, { decision: "removed" })).status).toBe(404);
    expect((await api.call(admin, "GET", `/api/groups/${slug}`)).body.name).toBe(`Group ${count - 1}`);
  });
});

describe("details", () => {
  test("change one by one, and are checked", async () => {
    const admin = api.addUser();
    const { slug } = addGroup({ [admin]: "admin" }, { description: "Before" });
    const patch = (body: unknown) => api.call(admin, "PATCH", `/api/groups/${slug}`, body);
    expect((await patch({ accent: "purple" })).status).toBe(200);
    expect((await patch({ name: "New name" })).status).toBe(200);
    expect((await api.call(admin, "GET", `/api/groups/${slug}`)).body).toMatchObject({ name: "New name", description: "Before", accent: "purple" });
    await patch({ accent: null, description: "" });
    expect((await api.call(admin, "GET", `/api/groups/${slug}`)).body).toMatchObject({ name: "New name", description: "", accent: null });
    expect((await patch({ accent: "url(evil)", name: "a" })).body.fields).toEqual({ accent: "invalid", name: "too_short" });
  });
});

describe("members", () => {
  test("are sorted, searched, and paged on the server", async () => {
    const [admin, ani, budi] = [api.addUser("Zul"), api.addUser("Ani"), api.addUser("Budi")];
    const { id, slug } = addGroup({ [admin]: "admin", [ani]: "member", [budi]: "member", [api.addUser("Menunggu")]: "requested" });
    api.addPost(budi, { group_id: id, created_at: 5000 });
    api.addPost(budi, { group_id: id, created_at: 9000 });
    api.addPost(ani);
    const get = async (query: string) => (await api.call(admin, "GET", `/api/groups/${slug}/managed-members?${query}`)).body;
    const names = async (query: string) => (await get(query)).items.map((m: any) => m.person.name);
    expect(await names("sort=name")).toEqual(["Ani", "Budi", "Zul"]);
    expect(await names("sort=name&direction=desc")).toEqual(["Zul", "Budi", "Ani"]);
    expect(await names("sort=joined&direction=asc")).toEqual(["Zul", "Ani", "Budi"]);
    expect(await names("query=ud")).toEqual(["Budi"]);
    expect(await names("query=%25")).toEqual([]);
    expect(await names("role=admin")).toEqual(["Zul"]);
    expect(await get("sort=posts&pageSize=1")).toMatchObject({
      page: 1, pageSize: 1, totalItems: 3, items: [{ postCount: 2, reportCount: 0, isAdmin: false, lastPostAt: new Date(9000).toISOString() }],
    });
    expect((await api.call(admin, "GET", `/api/groups/${slug}/managed-members?sort=password_hash`)).status).toBe(422);
  });

  test("get another role or leave together, but never the viewer", async () => {
    const [admin, a, b, outsider] = [api.addUser(), api.addUser(), api.addUser(), api.addUser()];
    const { slug } = addGroup({ [admin]: "admin", [a]: "member", [b]: "member" });
    const path = (...ids: number[]) => `/api/groups/${slug}/managed-members?ids=${ids.join(",")}`;
    expect((await api.call(admin, "PATCH", path(admin, a, outsider), { isAdmin: true })).body).toEqual({ ids: [a] });
    expect((await api.call(admin, "PATCH", path(admin, a), { isAdmin: false })).body).toEqual({ ids: [a] });
    expect((await api.call(admin, "PATCH", path(a), { isAdmin: "yes" })).status).toBe(422);
    expect((await api.call(admin, "DELETE", path(admin, a, b))).body).toEqual({ ids: [a, b] });
    expect((await api.call(a, "GET", `/api/groups/${slug}`)).body.membership).toBe("none");
    expect((await api.call(admin, "GET", `/api/groups/${slug}`)).body.membership).toBe("admin");
    const log = (await api.call(admin, "GET", `/api/groups/${slug}/log`)).body.items;
    expect(log.map((l: any) => l.kind).sort()).toEqual(["admin_added", "admin_removed", "member_removed", "member_removed"]);
    expect(log.every((l: any) => l.actor.id === admin && [a, b].includes(l.subject.id))).toBeTrue();
  });
});

describe("reports", () => {
  const setUp = (row: Record<string, unknown> = {}) => {
    const [admin, author, reader] = [api.addUser("Admin"), api.addUser("Author"), api.addUser("Reader")];
    const group = addGroup({ [admin]: "admin", [author]: "member", [reader]: "member" }, row);
    return { admin, author, reader, ...group, post: api.addPost(author, { group_id: group.id, text: "Buy\n\nthis!" }) };
  };
  const report = (user: number, post: number, body: unknown = { reason: "spam" }) => api.call(user, "POST", `/api/posts/${post}/reports`, body);
  const reports = async (admin: number, slug: string, status = "open") => (await api.call(admin, "GET", `/api/groups/${slug}/reports?status=${status}`)).body.items;

  test("reach the admins, once per person", async () => {
    const { admin, author, reader, slug, post } = setUp();
    expect((await report(reader, post, { reason: "spam", note: " Again " })).status).toBe(201);
    expect((await report(reader, post)).status).toBe(201);
    expect(await reports(admin, slug)).toMatchObject([
      { postId: post, excerpt: "Buy this!", author: { id: author }, reporter: { id: reader }, reason: "spam", note: "Again", status: "open", handledBy: null },
    ]);
    expect((await api.call(admin, "GET", `/api/groups/${slug}/reports/count`)).body).toEqual({ open: 1 });
    expect((await report(reader, post, { reason: "boring" })).status).toBe(422);
  });

  test("are only for posts of a group that the reporter can see, and not for one's own", async () => {
    const { author, post } = setUp({ is_private: 1 });
    const stranger = api.addUser();
    expect((await report(stranger, post)).status).toBe(404);
    expect((await report(author, post)).status).toBe(403);
    expect((await report(stranger, api.addPost(author))).status).toBe(404);
  });

  test("keeping a post answers everybody who reported it", async () => {
    const { admin, reader, slug, post } = setUp();
    await report(reader, post);
    await report(admin, post, { reason: "other" });
    const [first] = await reports(admin, slug);
    expect((await api.call(admin, "PUT", `/api/groups/${slug}/reports/${first.id}`, { decision: "kept" })).body).toMatchObject({ status: "kept", handledBy: { id: admin } });
    expect(await reports(admin, slug)).toEqual([]);
    expect(await reports(admin, slug, "closed")).toHaveLength(2);
    expect((await api.call(reader, "GET", `/api/posts/${post}`)).status).toBe(200);
    expect((await api.call(admin, "PUT", `/api/groups/${slug}/reports/${first.id}`, { decision: "removed" })).status).toBe(409);
  });

  test("removing deletes the post and keeps the report", async () => {
    const { admin, author, reader, slug, post } = setUp();
    await report(reader, post);
    const [first] = await reports(admin, slug);
    expect((await api.call(admin, "PUT", `/api/groups/${slug}/reports/${first.id}`, { decision: "removed" })).body).toMatchObject({ status: "removed", postId: null, excerpt: "Buy this!" });
    expect((await api.call(author, "GET", `/api/posts/${post}`)).status).toBe(404);
    expect((await api.call(admin, "GET", `/api/groups/${slug}/log`)).body.items).toMatchObject([{ kind: "post_removed", actor: { id: admin }, subject: { id: author } }]);
  });

  test("close when the author deletes the post, without a line in the log", async () => {
    const { admin, author, reader, slug, post } = setUp();
    await report(reader, post);
    await api.call(author, "DELETE", `/api/posts/${post}`);
    expect(await reports(admin, slug)).toEqual([]);
    expect(await reports(admin, slug, "closed")).toMatchObject([{ status: "removed", handledBy: null }]);
    expect((await api.call(admin, "GET", `/api/groups/${slug}/log`)).body.items).toEqual([]);
  });
});
