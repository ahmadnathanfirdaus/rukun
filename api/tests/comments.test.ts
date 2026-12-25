import { afterAll, describe, expect, test } from "bun:test";
import type { Comment } from "rukun-contract";
import { createCommentsModule } from "../src/contexts/comments/module.ts";
import type { AppEvent } from "../src/shared/app-events.ts";
import type { Call } from "../src/shared/http/endpoint.ts";
import type { Dependencies } from "../src/shared/module.ts";
import { createTestApi } from "./support.ts";

const api = createTestApi();
afterAll(() => api.stop());

const addComment = (post_id: number, author_id: number, row: Record<string, unknown> = {}) =>
  api.insert("comments", { post_id, author_id, text: "Hai", created_at: Date.now(), ...row });
const commentsOf = (viewer: number | null, post: number, query = "") => api.call(viewer, "GET", `/api/posts/${post}/comments${query}`);
const write = (viewer: number, post: number, body: unknown) => api.call(viewer, "POST", `/api/posts/${post}/comments`, body);
const textsOf = (response: { body: { items: Comment[] } }) => response.body.items.map((c) => c.text);

describe("comment visibility", () => {
  const [author, friend, stranger, member] = [api.addUser(), api.addUser(), api.addUser(), api.addUser()];
  api.befriend(author, friend);
  const group = api.insert("groups", { slug: "tertutup", name: "Tertutup", cover_url: "/g.svg", is_private: 1, category: "hobby", created_at: 1 });
  api.db.query("INSERT INTO group_members VALUES (?, ?, 'member', 1), (?, ?, 'requested', 1)").run(group, member, group, stranger);
  const cases: [string, number, number[]][] = [
    ["public", api.addPost(author), [author, friend, stranger, member]],
    ["friends", api.addPost(author, { audience: "friends" }), [author, friend]],
    ["only me", api.addPost(author, { audience: "only_me" }), [author]],
    ["private group", api.addPost(author, { group_id: group }), [author, member]],
  ];

  for (const [name, post, allowed] of cases) {
    test(`${name}: reading, writing and deleting follow the post`, async () => {
      for (const viewer of [author, friend, stranger, member]) {
        const canSee = allowed.includes(viewer);
        // Written by the viewer, as if the post had been visible to them before.
        const own = addComment(post, viewer);
        expect((await commentsOf(viewer, post)).status).toBe(canSee ? 200 : 404);
        expect((await commentsOf(viewer, post, `?parentId=${own}`)).status).toBe(canSee ? 200 : 404);
        expect((await write(viewer, post, { text: "Hai" })).status).toBe(canSee ? 201 : 404);
        expect((await api.call(viewer, "DELETE", `/api/comments/${own}`)).status).toBe(canSee ? 200 : 404);
      }
    });
  }

  test("needs signing in", async () => {
    expect((await commentsOf(null, cases[0][1])).status).toBe(401);
  });
});

describe("comments", () => {
  test("are listed oldest first, page by page, with their details", async () => {
    const [author, reader] = [api.addUser(), api.addUser("Budi")];
    const post = api.addPost(author);
    const ids = [3, 1, 2, 2, 2].map((created_at, i) => addComment(post, reader, { created_at, text: `k${i}` }));
    addComment(post, author, { parent_id: ids[1], text: "reply" });
    api.db.query("INSERT INTO comment_reactions VALUES (?, ?, 'haha', 1)").run(ids[1], reader);

    const texts: string[] = [];
    for (let cursor: string | null = ""; cursor !== null;) {
      const page = await commentsOf(reader, post, `?limit=2&cursor=${cursor}`);
      texts.push(...textsOf(page));
      cursor = page.body.nextCursor;
    }
    expect(texts).toEqual(["k1", "k2", "k3", "k4", "k0"]);
    expect((await commentsOf(reader, post)).body.items[0]).toEqual({
      id: ids[1], postId: post, parentId: null, text: "k1", createdAt: "1970-01-01T00:00:00.001Z", replyCount: 1, canDelete: true,
      author: expect.objectContaining({ id: reader, name: "Budi" }), reactions: { total: 1, top: ["haha"], mine: "haha" },
    });
    expect(textsOf(await commentsOf(reader, post, `?parentId=${ids[1]}`))).toEqual(["reply"]);
    expect((await commentsOf(reader, post, "?parentId=abc")).status).toBe(404);
  });

  test("replies to a reply join the same thread", async () => {
    const author = api.addUser();
    const post = api.addPost(author);
    const top = (await write(author, post, { text: "  Satu  " })).body;
    expect(top).toMatchObject({ text: "Satu", parentId: null, replyCount: 0, reactions: { total: 0, top: [], mine: null } });
    const reply = (await write(author, post, { text: "Dua", parentId: top.id })).body;
    const nested = (await write(author, post, { text: "Tiga", parentId: reply.id })).body;
    expect([reply.parentId, nested.parentId]).toEqual([top.id, top.id]);
    expect(textsOf(await commentsOf(author, post))).toEqual(["Satu"]);
    expect(textsOf(await commentsOf(author, post, `?parentId=${top.id}`))).toEqual(["Dua", "Tiga"]);
  });

  test("rejects invalid input", async () => {
    const author = api.addUser();
    const post = api.addPost(author);
    const elsewhere = addComment(api.addPost(author, { audience: "only_me" }), author);
    const cases: [unknown, Record<string, string>][] = [
      [{ text: " " }, { text: "required" }],
      [{ text: "a".repeat(2001) }, { text: "too_long" }],
      [{ text: "a", parentId: "1" }, { parentId: "invalid" }],
      [{ text: "a", parentId: elsewhere }, { parentId: "invalid" }],
      [{ text: "a", parentId: 999_999 }, { parentId: "invalid" }],
    ];
    for (const [body, fields] of cases) expect((await write(author, post, body)).body.fields).toEqual(fields);
  });

  test("the comment author and the post author delete, together with replies", async () => {
    const [author, writer, other] = [api.addUser(), api.addUser(), api.addUser()];
    const post = api.addPost(author);
    const [first, second] = [addComment(post, writer), addComment(post, writer)];
    const reply = addComment(post, other, { parent_id: first });
    expect((await commentsOf(other, post)).body.items.map((c: Comment) => c.canDelete)).toEqual([false, false]);
    expect((await commentsOf(author, post)).body.items.map((c: Comment) => c.canDelete)).toEqual([true, true]);
    expect((await api.call(other, "DELETE", `/api/comments/${first}`)).status).toBe(403);
    expect((await api.call(author, "DELETE", `/api/comments/${first}`)).status).toBe(200);
    expect((await api.call(other, "DELETE", `/api/comments/${reply}`)).status).toBe(404);
    expect((await api.call(writer, "DELETE", `/api/comments/${second}`)).status).toBe(200);
    expect((await commentsOf(author, post)).body.items).toEqual([]);
  });

  test("announces comments, naming the person who was answered", async () => {
    const [author, a, b] = [api.addUser(), api.addUser(), api.addUser()];
    const postId = api.addPost(author);
    const events: AppEvent[] = [];
    const routes = createCommentsModule({ db: api.db, now: Date.now, events: { emit: (e) => events.push(e), on: () => {} } } as Partial<Dependencies> as Dependencies);
    const create = async (viewerId: number, body: Record<string, unknown>) =>
      ((await routes["POST /api/posts/:id/comments"]!({ viewerId, params: { id: String(postId) }, json: async () => body } as Partial<Call> as Call)) as { body: Comment }).body.id;
    const top = await create(a, { text: "Satu" });
    const reply = await create(b, { text: "Dua", parentId: top });
    const nested = await create(a, { text: "Tiga", parentId: reply });
    const base = { type: "comment.created", postId, postAuthorId: author } as const;
    expect(events).toEqual([
      { ...base, actorId: a, commentId: top, parentAuthorId: null },
      { ...base, actorId: b, commentId: reply, parentAuthorId: a },
      { ...base, actorId: a, commentId: nested, parentAuthorId: b },
    ]);
  });
});
