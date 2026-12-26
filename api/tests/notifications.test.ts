import { afterAll, beforeAll, beforeEach, describe, expect, test } from "bun:test";
import type { Notification, ServerEvent } from "rukun-contract";
import { createNotificationsModule } from "../src/contexts/notifications/module.ts";
import { createAppEvents, type AppEvents } from "../src/shared/app-events.ts";
import type { Dependencies } from "../src/shared/module.ts";
import type { RealtimeHub } from "../src/shared/realtime/hub.ts";
import { createTestApi, type TestApi } from "./support.ts";

let api: TestApi;
let events: AppEvents;
let sent: { to: number[]; event: ServerEvent }[];
let time = Date.now();

beforeAll(() => {
  api = createTestApi();
  events = createAppEvents();
  // A second copy of the module on the same database: this file reports the events itself and records what is pushed.
  const realtime = {
    send: (to: Iterable<number>, event: ServerEvent) => sent.push({ to: [...to], event }),
    isConnected: () => true,
  } as unknown as RealtimeHub;
  createNotificationsModule({ db: api.db, events, realtime, now: () => ++time } as unknown as Dependencies);
});
beforeEach(() => { sent = []; });
afterAll(() => api.stop());

const list = async (userId: number, query = ""): Promise<{ items: Notification[]; nextCursor: string | null }> =>
  (await api.call(userId, "GET", `/api/notifications${query}`)).body;
const countsOf = async (userId: number) => (await api.call(userId, "GET", "/api/counts")).body;
const pushed = (type: ServerEvent["type"]) => sent.filter((s) => s.event.type === type);
const addComment = (post_id: number, author_id: number, text: string, parent_id: number | null = null): number =>
  api.insert("comments", { post_id, author_id, text, parent_id, created_at: Date.now() });
const usernameOf = (id: number) => api.db.query<{ username: string }, [number]>("SELECT username FROM users WHERE id = ?").get(id)!.username;
const addGroup = (name: string, is_private: number, ...members: number[]): number => {
  const id = api.insert("groups", { slug: `${name.toLowerCase()}-${crypto.randomUUID()}`, name, cover_url: "/g.svg", is_private, category: "hobby", created_at: 1 });
  for (const user_id of members) api.insert("group_members", { group_id: id, user_id, role: "member", joined_at: 1 });
  return id;
};
const request = (from: number, to: number) =>
  api.insert("friendships", { user_a: Math.min(from, to), user_b: Math.max(from, to), requested_by: from, created_at: 1, accepted_at: null });

describe("friends", () => {
  test("a request notifies, and accepting it answers the sender", async () => {
    const [ani, budi] = [api.addUser(), api.addUser()];
    request(ani, budi);
    events.emit({ type: "friend.requested", actorId: ani, userId: budi });
    expect((await list(budi)).items).toMatchObject([
      { kind: "friend_request", actor: { id: ani }, otherCount: 0, excerpt: null, reaction: null, href: `/${usernameOf(ani)}`, isRead: false },
    ]);
    expect(await countsOf(budi)).toEqual({ notifications: 1, messages: 0, friendRequests: 1 });
    expect(pushed("notification.new")).toMatchObject([{ to: [budi], event: { notification: { kind: "friend_request" } } }]);
    expect(pushed("counts")).toMatchObject([{ to: [budi], event: { counts: { notifications: 1, friendRequests: 1 } } }]);

    sent = [];
    api.db.query("UPDATE friendships SET accepted_at = 1 WHERE requested_by = ?").run(ani);
    events.emit({ type: "friend.accepted", actorId: budi, userId: ani });
    expect((await list(ani)).items).toMatchObject([{ kind: "friend_accepted", actor: { id: budi }, href: `/${usernameOf(budi)}` }]);
    expect(await countsOf(budi)).toEqual({ notifications: 0, messages: 0, friendRequests: 0 });
    expect(pushed("counts").map((s) => s.to[0]).sort()).toEqual([ani, budi].sort());
  });

  test("a withdrawn request disappears, whoever ended it", async () => {
    const [ani, budi] = [api.addUser(), api.addUser()];
    events.emit({ type: "friend.requested", actorId: ani, userId: budi });
    events.emit({ type: "friend.removed", actorId: ani, userId: budi });
    expect((await list(budi)).items).toEqual([]);
    events.emit({ type: "friend.requested", actorId: ani, userId: budi });
    sent = [];
    events.emit({ type: "friend.removed", actorId: budi, userId: ani });
    expect((await list(budi)).items).toEqual([]);
    expect(pushed("counts").length).toBe(2);
  });

  test("requests from different people stay separate", async () => {
    const [ani, budi, citra] = [api.addUser(), api.addUser(), api.addUser()];
    for (const actorId of [ani, budi, ani]) events.emit({ type: "friend.requested", actorId, userId: citra });
    expect((await list(citra)).items.map((n) => n.actor.id)).toEqual([ani, budi]);
  });
});

describe("posts and comments", () => {
  test("reactions are grouped per post and repeated ones change the same entry", async () => {
    const [ani, budi, citra] = [api.addUser(), api.addUser(), api.addUser()];
    const post = api.addPost(ani, { text: "Morning\n\nin   Bromo" });
    const react = (actorId: number, reaction: "like" | "love" | "haha") =>
      events.emit({ type: "post.reacted", actorId, postId: post, authorId: ani, reaction });
    react(ani, "like");
    expect((await list(ani)).items).toEqual([]);
    react(budi, "like");
    react(citra, "love");
    expect(pushed("notification.new").length).toBe(2);
    react(citra, "haha");
    expect(pushed("notification.new").length).toBe(2);
    const { items } = await list(ani);
    expect(items).toMatchObject([
      { kind: "post_reaction", actor: { id: citra }, otherCount: 1, reaction: "haha", excerpt: "Morning in Bromo", href: `/posts/${post}` },
    ]);
    expect((await countsOf(ani)).notifications).toBe(1);
  });

  test("a comment tells the post author, a reply tells the person answered", async () => {
    const [ani, budi, citra] = [api.addUser(), api.addUser(), api.addUser()];
    const post = api.addPost(ani);
    const comment = addComment(post, budi, "Great!");
    events.emit({ type: "comment.created", actorId: budi, commentId: comment, postId: post, postAuthorId: ani, parentAuthorId: null });
    const reply = addComment(post, citra, "x".repeat(300), comment);
    events.emit({ type: "comment.created", actorId: citra, commentId: reply, postId: post, postAuthorId: ani, parentAuthorId: budi });

    const forAni = (await list(ani)).items;
    expect(forAni).toMatchObject([{ kind: "post_comment", actor: { id: citra }, otherCount: 1, href: `/posts/${post}` }]);
    expect(forAni[0].excerpt).toBe(`${"x".repeat(100)}…`);
    expect((await list(budi)).items).toMatchObject([{ kind: "comment_reply", actor: { id: citra }, href: `/posts/${post}` }]);

    const own = addComment(post, ani, "Thank you");
    const answer = addComment(post, budi, "You're welcome", own);
    sent = [];
    events.emit({ type: "comment.created", actorId: budi, commentId: answer, postId: post, postAuthorId: ani, parentAuthorId: ani });
    expect(pushed("notification.new")).toMatchObject([{ event: { notification: { kind: "comment_reply", excerpt: "You're welcome" } } }]);

    events.emit({ type: "comment.reacted", actorId: ani, commentId: comment, postId: post, authorId: budi, reaction: "love" });
    expect((await list(budi)).items[0]).toMatchObject({ kind: "comment_reaction", reaction: "love", excerpt: "Great!" });
  });

  test("shares are grouped by the original and hidden when the receiver cannot see them", async () => {
    const [ani, budi, citra, dewi] = [api.addUser(), api.addUser(), api.addUser(), api.addUser()];
    const original = api.addPost(ani, { text: "Original" });
    const share = (actorId: number, audience: string) => {
      const postId = api.addPost(actorId, { shared_post_id: original, is_share: 1, audience, text: "Look at this" });
      events.emit({ type: "post.shared", actorId, postId, originalAuthorId: ani });
    };
    share(budi, "public");
    share(citra, "public");
    share(dewi, "only_me");
    expect((await list(ani)).items).toMatchObject([
      { kind: "post_share", actor: { id: citra }, otherCount: 1, excerpt: "Original", href: `/posts/${original}` },
    ]);
  });

  test("a post that became invisible takes its notifications along", async () => {
    const [ani, budi, citra] = [api.addUser(), api.addUser(), api.addUser()];
    api.befriend(ani, budi);
    const post = api.addPost(ani, { audience: "friends" });
    const comment = addComment(post, budi, "Hello");
    const react = () => events.emit({ type: "comment.reacted", actorId: citra, commentId: comment, postId: post, authorId: budi, reaction: "like" });
    react();
    expect((await countsOf(budi)).notifications).toBe(1);
    api.db.query("DELETE FROM friendships").run();
    expect((await list(budi)).items).toEqual([]);
    expect((await countsOf(budi)).notifications).toBe(0);
    sent = [];
    events.emit({ type: "comment.reacted", actorId: ani, commentId: comment, postId: post, authorId: budi, reaction: "like" });
    expect(sent).toEqual([]);
  });

  test("a group post reaches only members who are friends of the author", async () => {
    const [author, friend, stranger, outsider, waiting] = [1, 2, 3, 4, 5].map(() => api.addUser());
    for (const id of [friend, outsider, waiting]) api.befriend(author, id);
    const group = addGroup("Pesepeda", 1, author, friend, stranger);
    api.insert("group_members", { group_id: group, user_id: waiting, role: "requested", joined_at: 1 });
    const postId = api.addPost(author, { group_id: group });
    events.emit({ type: "post.created", actorId: author, postId, groupId: group });
    events.emit({ type: "post.created", actorId: author, postId: api.addPost(author), groupId: null });

    expect(pushed("notification.new").map((s) => s.to)).toEqual([[friend]]);
    const { items } = await list(friend);
    expect(items).toMatchObject([{ kind: "group_post", excerpt: "Pesepeda" }]);
    expect(items[0].href).toMatch(/^\/groups\/pesepeda-/);
    api.db.query("DELETE FROM group_members WHERE user_id = ?").run(friend);
    expect((await list(friend)).items).toEqual([]);
  });

  test("invitations and birthdays, which only exist as dummy data, are readable", async () => {
    const [ani, budi] = [api.addUser(), api.addUser()];
    const event = api.insert("events", { host_id: budi, title: "Housewarming", cover_url: "/e.svg", place: "Solo", starts_at: 1, ends_at: 2 });
    api.insert("notifications", { user_id: ani, actor_id: budi, kind: "event_invite", event_id: event, created_at: 2 });
    api.insert("notifications", { user_id: ani, actor_id: budi, kind: "birthday", created_at: 1 });
    expect((await list(ani)).items).toMatchObject([
      { kind: "event_invite", excerpt: "Housewarming", href: `/events/${event}` }, { kind: "birthday", href: `/${usernameOf(budi)}` },
    ]);
  });
});

describe("reading and paging", () => {
  const fill = (owner: number, count: number): number[] => Array.from({ length: count }, () => {
    const post = api.addPost(owner);
    for (const actorId of [api.addUser(), api.addUser()]) events.emit({ type: "post.reacted", actorId, postId: post, authorId: owner, reaction: "like" });
    return post;
  });

  test("pages do not repeat or skip groups while new ones arrive", async () => {
    const ani = api.addUser();
    const posts = fill(ani, 5);
    const first = await list(ani, "?limit=2");
    fill(ani, 1);
    const second = await list(ani, `?limit=2&cursor=${first.nextCursor}`);
    const third = await list(ani, `?limit=2&cursor=${second.nextCursor}`);
    expect([first, second, third].flatMap((p) => p.items.map((n) => n.href))).toEqual(posts.reverse().map((id) => `/posts/${id}`));
    expect(third.nextCursor).toBeNull();
  });

  test("marks one group, then all", async () => {
    const [ani, budi] = [api.addUser(), api.addUser()];
    fill(ani, 3);
    const [newest] = (await list(ani)).items;
    expect((await api.call(budi, "PUT", `/api/notifications/${newest.id}/read`)).status).toBe(404);
    expect((await api.call(ani, "PUT", `/api/notifications/${newest.id}/read`)).status).toBe(200);
    expect((await list(ani)).items.map((n) => n.isRead)).toEqual([true, false, false]);
    expect((await countsOf(ani)).notifications).toBe(2);

    const tab = await api.connect(ani);
    await api.call(ani, "PUT", "/api/notifications/read");
    expect((await list(ani)).items.every((n) => n.isRead)).toBe(true);
    expect(tab.events).toEqual([{ type: "counts", counts: { notifications: 0, messages: 0, friendRequests: 0 } }]);
    tab.socket.close();
  });

  test("a new reaction makes a read group unread again", async () => {
    const [ani, budi] = [api.addUser(), api.addUser()];
    const [post] = fill(ani, 1);
    await api.call(ani, "PUT", "/api/notifications/read");
    events.emit({ type: "post.reacted", actorId: budi, postId: post, authorId: ani, reaction: "wow" });
    expect((await list(ani)).items).toMatchObject([{ isRead: false, otherCount: 2, actor: { id: budi } }]);
  });

  test("needs sign-in", async () => {
    expect((await api.call(null, "GET", "/api/notifications")).status).toBe(401);
    expect((await api.call(null, "GET", "/api/counts")).status).toBe(401);
  });
});

describe("dismissing", () => {
  const react = (actorId: number, authorId: number, postId: number) => events.emit({ type: "post.reacted", actorId, postId, authorId, reaction: "like" });

  test("takes away the whole line, leaves what comes later, and can be undone", async () => {
    const [ani, budi, citra, dewi] = [api.addUser(), api.addUser(), api.addUser(), api.addUser()];
    const post = api.addPost(ani);
    react(budi, ani, post);
    react(citra, ani, post);
    const [line] = (await list(ani)).items;
    expect(line.otherCount).toBe(1);
    const dismiss = (user: number, method: "PUT" | "DELETE", id = line.id) => api.call(user, method, `/api/notifications/${id}/dismissed`);
    expect((await dismiss(ani, "PUT")).status).toBe(200);
    expect([(await list(ani)).items, (await countsOf(ani)).notifications]).toEqual([[], 0]);
    await dismiss(ani, "DELETE");
    expect([(await list(ani)).items, (await countsOf(ani)).notifications]).toEqual([[line], 1]);

    await dismiss(ani, "PUT");
    react(dewi, ani, post);
    const [later] = (await list(ani)).items;
    expect([later.actor.id, later.otherCount]).toEqual([dewi, 0]);
    // Undoing the second one does not bring back the first.
    await dismiss(ani, "PUT", later.id);
    await dismiss(ani, "DELETE", later.id);
    expect((await list(ani)).items.map((n) => [n.id, n.otherCount])).toEqual([[later.id, 0]]);
    expect((await dismiss(budi, "PUT")).status).toBe(404);
  });
});
