import { afterAll, describe, expect, test } from "bun:test";
import type { Reactor } from "rukun-contract";
import { createReactionsModule } from "../src/contexts/reactions/module.ts";
import type { AppEvent } from "../src/shared/app-events.ts";
import type { Call } from "../src/shared/http/endpoint.ts";
import type { Dependencies } from "../src/shared/module.ts";
import { createTestApi } from "./support.ts";

const api = createTestApi();
afterAll(() => api.stop());

const addComment = (post_id: number, author_id: number) => api.insert("comments", { post_id, author_id, text: "Hai", created_at: 1 });
type Target = "posts" | "comments";
const react = (viewer: number | null, target: Target, id: number, kind: unknown) => api.call(viewer, "PUT", `/api/${target}/${id}/reaction`, { kind });

describe("reaction visibility", () => {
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
    test(`${name}: the post and its comments`, async () => {
      for (const [target, id] of [["posts", post], ["comments", addComment(post, author)]] as const) {
        for (const viewer of [author, friend, stranger, member]) {
          const expected = allowed.includes(viewer) ? 200 : 404;
          expect((await react(viewer, target, id, "like")).status).toBe(expected);
          expect((await api.call(viewer, "GET", `/api/${target}/${id}/reactions`)).status).toBe(expected);
          expect((await api.call(viewer, "DELETE", `/api/${target}/${id}/reaction`)).status).toBe(expected);
        }
      }
    });
  }
  test("needs signing in", async () => {
    expect((await react(null, "posts", cases[0][1], "like")).status).toBe(401);
    expect((await api.call(null, "GET", `/api/posts/${cases[0][1]}/reactions`)).status).toBe(401);
  });
});

for (const target of ["posts", "comments"] as const) {
  describe(`reacting to ${target}`, () => {
    const author = api.addUser();
    const post = api.addPost(author);
    const id = target === "posts" ? post : addComment(post, author);
    const people = Array.from({ length: 8 }, () => api.addUser());

    test("keeps one reaction per person and names the top three", async () => {
      expect((await react(people[0], target, id, "haha")).body).toEqual({ total: 1, top: ["haha"], mine: "haha" });
      expect((await react(people[0], target, id, "sad")).body).toEqual({ total: 1, top: ["sad"], mine: "sad" });
      for (const [i, kind] of ["sad", "love", "love", "love", "angry", "wow"].entries()) await react(people[i + 1], target, id, kind);
      expect((await react(people[7], target, id, "wow")).body).toEqual({ total: 8, top: ["love", "wow", "sad"], mine: "wow" });
      expect((await api.call(people[7], "DELETE", `/api/${target}/${id}/reaction`)).body).toEqual({ total: 7, top: ["love", "sad", "wow"], mine: null });
    });
    test("lists who reacted, optionally by kind", async () => {
      const reactors = async (query = "") => (await api.call(author, "GET", `/api/${target}/${id}/reactions${query}`)).body as Reactor[];
      expect(await reactors()).toHaveLength(7);
      const loving = await reactors("?kind=love");
      expect(loving.map((r) => r.person.id).sort()).toEqual([people[2], people[3], people[4]].sort());
      expect(loving.every((r) => r.kind === "love")).toBe(true);
      expect((await api.call(author, "GET", `/api/${target}/${id}/reactions?kind=benci`)).status).toBe(422);
    });
    test("rejects unknown kinds", async () => {
      expect((await react(author, target, id, "benci")).body.fields).toEqual({ kind: "invalid" });
      expect((await react(author, target, id, undefined)).body.fields).toEqual({ kind: "required" });
    });
  });
}

test("the list of reactors stops at one hundred, newest first", async () => {
  const author = api.addUser();
  const post = api.addPost(author);
  const people = Array.from({ length: 105 }, () => api.addUser());
  people.forEach((user, i) => api.db.query("INSERT INTO post_reactions VALUES (?, ?, 'like', ?)").run(post, user, i));
  const { body } = await api.call(author, "GET", `/api/posts/${post}/reactions`);
  expect(body).toHaveLength(100);
  expect(body[0].person.id).toBe(people.at(-1)!);
});

test("announces a reaction only when it changes", async () => {
  const [author, actorId] = [api.addUser(), api.addUser()];
  const postId = api.addPost(author);
  const commentId = addComment(postId, author);
  const events: AppEvent[] = [];
  const routes = createReactionsModule({ db: api.db, now: Date.now, events: { emit: (e) => events.push(e), on: () => {} } } as Partial<Dependencies> as Dependencies);
  const put = (target: Target, id: number, kind: string) =>
    routes[`PUT /api/${target}/:id/reaction`]!({ viewerId: actorId, params: { id: String(id) }, json: async () => ({ kind }) } as Partial<Call> as Call);
  for (const kind of ["like", "like", "love"]) await put("posts", postId, kind);
  for (const kind of ["wow", "wow"]) await put("comments", commentId, kind);
  expect(events).toEqual([
    { type: "post.reacted", actorId, postId, authorId: author, reaction: "like" },
    { type: "post.reacted", actorId, postId, authorId: author, reaction: "love" },
    { type: "comment.reacted", actorId, commentId, postId, authorId: author, reaction: "wow" },
  ]);
});
