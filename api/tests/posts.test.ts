import { afterAll, describe, expect, test } from "bun:test";
import type { Post } from "rukun-contract";
import { createPostHydrator } from "../src/contexts/posts/hydrate.ts";
import { createPostsModule } from "../src/contexts/posts/module.ts";
import type { AppEvent } from "../src/shared/app-events.ts";
import type { Call } from "../src/shared/http/endpoint.ts";
import type { Dependencies } from "../src/shared/module.ts";
import { createTestApi } from "./support.ts";

const api = createTestApi();
afterAll(() => api.stop());

let count = 0;
const addGroup = (isPrivate: boolean) => {
  const slug = `group-${++count}`;
  const id = api.insert("groups", { slug, name: `Group ${count}`, cover_url: "/g.svg", is_private: isPrivate ? 1 : 0, category: "hobby", created_at: 1 });
  return { id, slug };
};
const join = (group: { id: number }, userId: number, role = "member") =>
  void api.db.query("INSERT INTO group_members VALUES (?, ?, ?, 1)").run(group.id, userId, role);
const addMedia = (ownerId: number, kind = "image") =>
  api.insert("media", { owner_id: ownerId, kind, url: `/m/${++count}.jpg`, width: 4, height: 3, alt: "Photo", created_at: 1 });
const usernameOf = (id: number) => api.db.query<{ username: string }, [number]>("SELECT username FROM users WHERE id = ?").get(id)!.username;
const idsOf = (response: { body: { items: Post[] } }) => response.body.items.map((p) => p.id);

/** Reads a whole list page by page. */
const readAll = async (viewer: number, path: string, limit: number): Promise<number[]> => {
  const ids: number[] = [];
  let cursor: string | null = "";
  while (cursor !== null) {
    const { body } = await api.call(viewer, "GET", `${path}?limit=${limit}&cursor=${cursor}`);
    ids.push(...body.items.map((p: Post) => p.id));
    cursor = body.nextCursor;
  }
  return ids;
};

/** Runs the posts routes without a server and records what they announce. */
const recordEvents = () => {
  const events: AppEvent[] = [];
  const routes = createPostsModule({
    db: api.db, now: Date.now, hydratePosts: createPostHydrator(api.db), events: { emit: (e) => events.push(e), on: () => {} },
  } as Partial<Dependencies> as Dependencies);
  const create = async (viewerId: number, body: Record<string, unknown>): Promise<Post> =>
    ((await routes["POST /api/posts"]!({ viewerId, json: async () => body } as Partial<Call> as Call)) as { body: Post }).body;
  return { events, create };
};

describe("post visibility", () => {
  const author = api.addUser();
  const friend = api.addUser();
  const stranger = api.addUser();
  const requested = api.addUser();
  const member = api.addUser();
  const applicant = api.addUser();
  api.befriend(author, friend);
  api.insert("friendships", { user_a: author, user_b: requested, requested_by: requested, created_at: 1 });
  const closed = addGroup(true);
  const opened = addGroup(false);
  for (const group of [closed, opened]) {
    join(group, author);
    join(group, member);
    join(group, applicant, "requested");
  }
  const posts = {
    public: api.addPost(author),
    friends: api.addPost(author, { audience: "friends" }),
    only_me: api.addPost(author, { audience: "only_me" }),
    private_group: api.addPost(author, { group_id: closed.id }),
    open_group: api.addPost(author, { group_id: opened.id }),
  };
  type Kind = keyof typeof posts;
  const viewers: [string, number, Kind[]][] = [
    ["author", author, ["public", "friends", "only_me", "private_group", "open_group"]],
    ["friend", friend, ["public", "friends", "open_group"]],
    ["stranger", stranger, ["public", "open_group"]],
    ["person with a pending request", requested, ["public", "open_group"]],
    ["group member", member, ["public", "private_group", "open_group"]],
    ["person waiting to join", applicant, ["public", "open_group"]],
  ];

  for (const [name, viewer, allowed] of viewers) {
    const seen = (ids: number[]) => (Object.keys(posts) as Kind[]).filter((k) => ids.includes(posts[k])).sort();
    const only = (...kinds: Kind[]) => allowed.filter((k) => kinds.includes(k)).sort();

    test(`${name}: single post`, async () => {
      for (const [kind, id] of Object.entries(posts)) {
        const { status } = await api.call(viewer, "GET", `/api/posts/${id}`);
        expect([kind, status]).toEqual([kind, allowed.includes(kind as Kind) ? 200 : 404]);
      }
    });
    test(`${name}: profile leaves out group posts`, async () => {
      expect(seen(idsOf(await api.call(viewer, "GET", `/api/users/${usernameOf(author)}/posts`)))).toEqual(only("public", "friends", "only_me"));
    });
    test(`${name}: groups`, async () => {
      expect(seen(idsOf(await api.call(viewer, "GET", `/api/groups/${closed.slug}/posts`)))).toEqual(only("private_group"));
      expect(seen(idsOf(await api.call(viewer, "GET", `/api/groups/${opened.slug}/posts`)))).toEqual(["open_group"]);
    });
    test(`${name}: feed never shows a hidden post`, async () => {
      const ids = seen(idsOf(await api.call(viewer, "GET", "/api/feed?limit=50")));
      expect(ids.filter((k) => !allowed.includes(k))).toEqual([]);
      const knowsAuthor = viewer === author || viewer === friend;
      expect(ids.includes("friends")).toBe(knowsAuthor);
      expect(ids.includes("open_group")).toBe(knowsAuthor || viewer === member);
      expect(ids.includes("private_group")).toBe(viewer === author || viewer === member);
    });
    test(`${name}: saved list and saving`, async () => {
      for (const [kind, id] of Object.entries(posts)) {
        const { status } = await api.call(viewer, "PUT", `/api/posts/${id}/saved`);
        expect([kind, status]).toEqual([kind, allowed.includes(kind as Kind) ? 200 : 404]);
        // As if it had been saved back when it was still visible.
        api.db.query("INSERT INTO saved_posts VALUES (?, ?, 1) ON CONFLICT DO NOTHING").run(viewer, id);
      }
      expect(seen(idsOf(await api.call(viewer, "GET", "/api/saved?limit=50")))).toEqual([...allowed].sort());
    });
    test(`${name}: writing to a hidden post`, async () => {
      if (viewer === author) return;
      for (const [kind, id] of Object.entries(posts)) {
        const expected = allowed.includes(kind as Kind) ? 403 : 404;
        expect((await api.call(viewer, "PATCH", `/api/posts/${id}`, { text: "Change" })).status).toBe(expected);
        expect((await api.call(viewer, "DELETE", `/api/posts/${id}`)).status).toBe(expected);
      }
    });
    test(`${name}: hydrating and shared originals`, async () => {
      const ids = Object.values(posts);
      const hydrate = createPostHydrator(api.db);
      expect(seen(hydrate(ids, viewer).map((p) => p.id))).toEqual([...allowed].sort());
      for (const [kind, id] of Object.entries(posts)) {
        const share = api.addPost(author, { shared_post_id: id, is_share: 1, created_at: 5 });
        const { shared } = hydrate([share], viewer)[0];
        expect([kind, shared === "unavailable" ? shared : shared?.id]).toEqual([kind, allowed.includes(kind as Kind) ? id : "unavailable"]);
        api.db.query("DELETE FROM posts WHERE id = ?").run(share);
      }
    });
  }

  test("everything needs signing in", async () => {
    for (const path of ["/api/feed", "/api/saved", `/api/posts/${posts.public}`, `/api/users/${usernameOf(author)}/posts`, `/api/groups/${opened.slug}/posts`]) {
      expect((await api.call(null, "GET", path)).status).toBe(401);
    }
  });
  test("unknown people, groups and posts are not found", async () => {
    for (const path of ["/api/users/not.there/posts", "/api/groups/missing/posts", "/api/posts/999999", "/api/posts/abc"]) {
      expect((await api.call(author, "GET", path)).status).toBe(404);
    }
  });
});

describe("hydrating posts", () => {
  test("builds the full post and keeps the order", async () => {
    const [author, viewer, other] = [api.addUser("Sari Dewi"), api.addUser(), api.addUser()];
    const post = api.addPost(author, { text: "Morning", background: null, feeling: "happy", location: "Bandung", created_at: 1000, edited_at: 2000 });
    const second = api.addPost(author);
    const [m1, m2] = [addMedia(author), addMedia(author)];
    api.db.query("INSERT INTO post_media VALUES (?, 1, ?), (?, 0, ?)").run(post, m1, post, m2);
    api.db.query("INSERT INTO post_reactions VALUES (?, ?, 'love', 1), (?, ?, 'love', 1), (?, ?, 'like', 1)").run(post, viewer, post, other, post, author);
    const comment = api.insert("comments", { post_id: post, author_id: other, text: "Hai", created_at: 1 });
    api.insert("comments", { post_id: post, parent_id: comment, author_id: other, text: "Hi again", created_at: 2 });
    api.addPost(other, { shared_post_id: post, is_share: 1 });
    await api.call(viewer, "PUT", `/api/posts/${post}/saved`);

    const hydrate = createPostHydrator(api.db);
    expect(hydrate([second, 999_999, post], viewer).map((p) => p.id)).toEqual([second, post]);
    expect(hydrate([], viewer)).toEqual([]);
    expect(hydrate([post], viewer)[0]).toEqual({
      id: post,
      author: { id: author, username: usernameOf(author), name: "Sari Dewi", avatarUrl: "/a.svg", isOnline: false },
      audience: "public", text: "Morning", background: null, feeling: "happy", location: "Bandung",
      media: [m2, m1].map((id) => expect.objectContaining({ id, kind: "image", width: 4, height: 3, alt: "Photo" })),
      group: null, shared: null,
      createdAt: "1970-01-01T00:00:01.000Z", editedAt: "1970-01-01T00:00:02.000Z",
      reactions: { total: 3, top: ["love", "like"], mine: "love" },
      commentCount: 2, shareCount: 1, isSaved: true, isMine: false, canDelete: false,
    });
    expect(hydrate([post], author)[0]).toMatchObject({ isMine: true, canDelete: true, isSaved: false, reactions: { mine: "like" } });

    const group = api.insert("groups", { slug: "group-delete", name: "Group", cover_url: "/g.svg", category: "local", created_at: 1 });
    api.insert("group_members", { group_id: group, user_id: viewer, role: "admin", joined_at: 1 });
    api.insert("group_members", { group_id: group, user_id: other, role: "member", joined_at: 1 });
    const inGroup = api.addPost(author, { group_id: group });
    expect(hydrate([inGroup], viewer)[0]).toMatchObject({ isMine: false, canDelete: true });
    expect(hydrate([inGroup], other)[0]).toMatchObject({ canDelete: false });
  });

  test("uses the same number of queries for one post and for many", () => {
    const author = api.addUser();
    const original = api.addPost(author);
    const ids = Array.from({ length: 30 }, () => api.addPost(author, { shared_post_id: original, is_share: 1 }));
    const countQueries = (list: number[]) => {
      let queries = 0;
      const db = new Proxy(api.db, {
        get: (target, name) => {
          if (name === "query") queries++;
          const value = Reflect.get(target, name);
          return typeof value === "function" ? value.bind(target) : value;
        },
      });
      expect(createPostHydrator(db)(list, author)).toHaveLength(list.length);
      return queries;
    };
    expect(countQueries(ids)).toBe(countQueries(ids.slice(0, 1)));
  });

  test("a deleted original becomes unavailable", async () => {
    const author = api.addUser();
    const original = api.addPost(author);
    const share = api.addPost(author, { shared_post_id: original, is_share: 1 });
    await api.call(author, "DELETE", `/api/posts/${original}`);
    expect((await api.call(author, "GET", `/api/posts/${share}`)).body.shared).toBe("unavailable");
  });
});

describe("feed", () => {
  test("pages without gaps or duplicates when posts share a timestamp", async () => {
    const [viewer, friend] = [api.addUser(), api.addUser()];
    api.befriend(viewer, friend);
    const expected = Array.from({ length: 23 }, (_, i) => api.addPost(friend, { audience: "friends", created_at: 9e14 + Math.floor(i / 5) })).reverse();
    const ids = await readAll(viewer, "/api/feed", 4);
    expect(ids.slice(0, 23)).toEqual(expected);
    expect(new Set(ids).size).toBe(ids.length);
    api.db.query("DELETE FROM posts WHERE author_id = ?").run(friend);
  });

  test("a new account sees public posts; someone with many friends sees only some of them", async () => {
    const stranger = api.addUser();
    const ids = Array.from({ length: 40 }, () => api.addPost(stranger, { created_at: 8e14 }));
    const hidden = api.addPost(stranger, { audience: "friends", created_at: 8e14 });
    const [newcomer, popular] = [api.addUser(), api.addUser()];
    for (let i = 0; i < 6; i++) api.befriend(popular, api.addUser());
    const all = await readAll(newcomer, "/api/feed", 50);
    expect(all).not.toContain(hidden);
    expect(ids.every((id) => all.includes(id))).toBe(true);
    expect((await readAll(popular, "/api/feed", 50)).filter((id) => ids.includes(id))).toHaveLength(5);
    api.db.query("DELETE FROM posts WHERE author_id = ?").run(stranger);
  });
});

describe("creating posts", () => {
  test("stores every field and attaches media in order", async () => {
    const author = api.addUser();
    const media = [addMedia(author), addMedia(author, "video")].reverse();
    const { status, body } = await api.call(author, "POST", "/api/posts", {
      text: "  Holiday  ", audience: "friends", feeling: "excited", location: "Bali", mediaIds: media,
    });
    expect(status).toBe(201);
    expect(body).toMatchObject({ text: "Holiday", audience: "friends", feeling: "excited", location: "Bali", isMine: true, editedAt: null });
    expect(body.media.map((m: { id: number }) => m.id)).toEqual(media);
    expect((await api.call(author, "POST", "/api/posts", { text: "Hello", audience: "public", background: "ocean" })).body.background).toBe("ocean");
  });

  test("rejects invalid input", async () => {
    const [author, other] = [api.addUser(), api.addUser()];
    const used = addMedia(author);
    expect((await api.call(author, "POST", "/api/posts", { text: "", audience: "public", mediaIds: [used] })).status).toBe(201);
    const forSale = addMedia(author);
    const listing = api.insert("listings", { seller_id: author, title: "Table", price: 1, city: "Solo", category: "home", condition: "good", created_at: 1 });
    api.db.query("INSERT INTO listing_media VALUES (?, 0, ?)").run(listing, forSale);
    const free = addMedia(author);
    const cases: [Record<string, unknown>, Record<string, string>][] = [
      [{ text: "  " }, { text: "required" }],
      [{ text: "a".repeat(5001) }, { text: "too_long" }],
      [{ audience: "everyone" }, { audience: "invalid" }],
      [{ audience: undefined }, { audience: "required" }],
      [{ background: "red" }, { background: "invalid" }],
      [{ background: "ocean", text: "a".repeat(131) }, { text: "too_long" }],
      [{ background: "ocean", mediaIds: [free] }, { background: "invalid" }],
      [{ feeling: "thirsty" }, { feeling: "invalid" }],
      [{ mediaIds: [used] }, { mediaIds: "invalid" }],
      [{ mediaIds: [forSale] }, { mediaIds: "invalid" }],
      [{ mediaIds: [addMedia(other)] }, { mediaIds: "invalid" }],
      [{ mediaIds: [999_999] }, { mediaIds: "invalid" }],
      [{ mediaIds: [addMedia(author, "audio")] }, { mediaIds: "invalid" }],
      [{ mediaIds: [addMedia(author, "file")] }, { mediaIds: "invalid" }],
      [{ mediaIds: Array.from({ length: 11 }, (_, i) => i + 1) }, { mediaIds: "too_long" }],
      [{ groupSlug: 12 }, { groupSlug: "invalid" }],
      [{ groupSlug: "" }, { groupSlug: "invalid" }],
    ];
    for (const [change, fields] of cases) {
      const { status, body } = await api.call(author, "POST", "/api/posts", { text: "Hello", audience: "public", ...change });
      expect([status, body.fields]).toEqual([422, fields]);
    }
  });

  test("group posts need membership and follow the group's openness", async () => {
    const [member, applicant, outsider] = [api.addUser(), api.addUser(), api.addUser()];
    const [closed, opened] = [addGroup(true), addGroup(false)];
    join(closed, member);
    join(opened, member);
    join(closed, applicant, "requested");
    const body = (groupSlug: string) => ({ text: "Hello group", audience: "public", groupSlug });
    for (const viewer of [applicant, outsider]) expect((await api.call(viewer, "POST", "/api/posts", body(closed.slug))).status).toBe(403);
    expect((await api.call(member, "POST", "/api/posts", body("missing"))).status).toBe(404);
    expect((await api.call(member, "POST", "/api/posts", body(closed.slug))).body).toMatchObject({ group: { slug: closed.slug }, audience: "friends" });
    expect((await api.call(member, "POST", "/api/posts", { ...body(opened.slug), audience: "only_me" })).body.audience).toBe("public");
  });

  test("sharing needs a visible, public original and never nests", async () => {
    const [author, friend, stranger] = [api.addUser(), api.addUser(), api.addUser()];
    api.befriend(author, friend);
    const closed = addGroup(true);
    join(closed, friend);
    const original = api.addPost(author, { text: "Original" });
    const limited = api.addPost(author, { audience: "friends" });
    const inGroup = api.addPost(author, { group_id: closed.id });
    const share = (viewer: number, sharedPostId: number) => api.call(viewer, "POST", "/api/posts", { text: "", audience: "public", sharedPostId });

    const first = await share(friend, original);
    expect(first.body.shared).toMatchObject({ id: original, text: "Original", shared: null });
    const second = await share(stranger, first.body.id);
    expect(second.body.shared.id).toBe(original);
    expect((await api.call(author, "GET", `/api/posts/${original}`)).body.shareCount).toBe(2);

    expect((await share(friend, limited)).status).toBe(403);
    expect((await share(stranger, limited)).status).toBe(404);
    expect((await share(friend, inGroup)).status).toBe(403);
    expect((await share(stranger, inGroup)).status).toBe(404);
    expect((await share(stranger, 999_999)).status).toBe(404);

    api.db.query("UPDATE posts SET audience = 'only_me' WHERE id = ?").run(original);
    expect((await api.call(stranger, "GET", `/api/posts/${first.body.id}`)).body.shared).toBe("unavailable");
    expect((await share(stranger, first.body.id)).status).toBe(404);
    await api.call(author, "DELETE", `/api/posts/${original}`);
    expect((await share(stranger, first.body.id)).status).toBe(404);
  });

  test("announces new posts and shares", async () => {
    const [author, member] = [api.addUser(), api.addUser()];
    const group = addGroup(false);
    join(group, member);
    const original = api.addPost(author);
    const { events, create } = recordEvents();
    const plain = await create(member, { text: "Hello", audience: "public" });
    const share = await create(member, { text: "", audience: "public", groupSlug: group.slug, sharedPostId: original });
    expect(events).toEqual([
      { type: "post.created", actorId: member, postId: plain.id, groupId: null },
      { type: "post.created", actorId: member, postId: share.id, groupId: group.id },
      { type: "post.shared", actorId: member, postId: share.id, originalAuthorId: author },
    ]);
  });
});

describe("changing posts", () => {
  test("only the author edits, and the rules still apply", async () => {
    const author = api.addUser();
    const plain = api.addPost(author);
    const colored = api.addPost(author, { background: "berry" });
    const patch = (id: number, body: unknown) => api.call(author, "PATCH", `/api/posts/${id}`, body);
    expect((await patch(plain, { audience: "friends" })).body).toMatchObject({ audience: "friends", text: "Hello", editedAt: null });
    const edited = (await patch(plain, { text: "New" })).body;
    expect(edited).toMatchObject({ audience: "friends", text: "New" });
    expect(edited.editedAt).toBeString();
    expect((await patch(plain, { text: "" })).body.fields).toEqual({ text: "required" });
    expect((await patch(plain, { text: null })).body.fields).toEqual({ text: "invalid" });
    expect((await patch(plain, { audience: "x" })).body.fields).toEqual({ audience: "invalid" });
    expect((await patch(colored, { text: "a".repeat(131) })).body.fields).toEqual({ text: "too_long" });
    const withMedia = await api.call(author, "POST", "/api/posts", { text: "Photo", audience: "public", mediaIds: [addMedia(author)] });
    expect((await patch(withMedia.body.id, { text: "" })).body.text).toBe("");
  });

  test("the author and group admins delete", async () => {
    const [author, admin, member] = [api.addUser(), api.addUser(), api.addUser()];
    const [group, otherGroup] = [addGroup(true), addGroup(false)];
    join(group, author);
    join(group, admin, "admin");
    join(group, member);
    join(otherGroup, member, "admin");
    const post = api.addPost(author, { group_id: group.id });
    expect((await api.call(member, "DELETE", `/api/posts/${post}`)).status).toBe(403);
    expect((await api.call(admin, "PATCH", `/api/posts/${post}`, { text: "x" })).status).toBe(403);
    expect((await api.call(admin, "DELETE", `/api/posts/${post}`))).toMatchObject({ status: 200, body: { id: post } });
    expect((await api.call(author, "GET", `/api/posts/${post}`)).status).toBe(404);
  });

  test("saving is ordered by the moment of saving and can be undone", async () => {
    const [author, viewer] = [api.addUser(), api.addUser()];
    const ids = [3, 1, 2].map((created_at) => api.addPost(author, { created_at }));
    ids.forEach((id, i) => api.db.query("INSERT INTO saved_posts VALUES (?, ?, ?)").run(viewer, id, i));
    expect(await readAll(viewer, "/api/saved", 2)).toEqual([...ids].reverse());
    expect((await api.call(viewer, "PUT", `/api/posts/${ids[0]}/saved`)).body).toEqual({ isSaved: true });
    expect((await api.call(viewer, "DELETE", `/api/posts/${ids[0]}/saved`)).body).toEqual({ isSaved: false });
    expect(await readAll(viewer, "/api/saved", 2)).toEqual([ids[2], ids[1]]);
  });
});

test("the feed stays fast with a full database", async () => {
  const big = createTestApi();
  const { db } = big;
  db.transaction(() => {
    const users = Array.from({ length: 600 }, () => big.addUser());
    const friendship = db.query("INSERT OR IGNORE INTO friendships VALUES (?, ?, ?, 1, 1)");
    // Person 600 stays without friends; everyone else gets about fifty.
    for (let a = 1; a < 600; a++) for (let step = 1; step <= 26; step++) if (a + step < 600) friendship.run(users[a - 1], users[a + step - 1], users[a - 1]);
    for (let i = 0; i < 6000; i++) {
      const id = big.addPost(users[i % 600], { created_at: 1_000_000 + i, audience: ["public", "friends", "only_me"][i % 3] });
      for (let r = 0; r < 5; r++) db.query("INSERT INTO post_reactions VALUES (?, ?, 'like', 1)").run(id, users[(i + r) % 600]);
      for (let c = 0; c < 3; c++) big.insert("comments", { post_id: id, author_id: users[(i + c) % 600], text: "Hai", created_at: 1 });
    }
  })();
  expect(db.query<{ n: number }, []>("SELECT count(*) AS n FROM friendships").get()!.n).toBeGreaterThan(15_000);

  const timings: Record<string, number> = {};
  for (const [name, viewer, cursor] of [["popular", 300, ""], ["newcomer", 600, ""], ["last page", 300, "1000100_1"]] as const) {
    const times: number[] = [];
    for (let i = 0; i < 7; i++) {
      const start = performance.now();
      expect((await big.call(viewer, "GET", `/api/feed?limit=20&cursor=${cursor}`)).status).toBe(200);
      times.push(performance.now() - start);
    }
    // The median ignores a pause caused by other work on the machine.
    timings[name] = times.sort((a, b) => a - b)[3];
  }
  big.stop();
  if (process.env.SHOW_TIMINGS) console.log(timings);
  for (const time of Object.values(timings)) expect(time).toBeLessThan(50);
}, 30_000);
