import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import indonesian from "../src/contexts/push/values-id/strings.json";
import { createQueue } from "../src/contexts/push/queue.ts";
import { sendToPushService } from "../src/contexts/push/transport.ts";
import { createPushBrowser } from "./push-browser.ts";
import { createTestApi, type TestApi } from "./support.ts";

let api: TestApi;
beforeEach(() => { api = createTestApi(); });
afterEach(() => api.stop());

const createBrowser = (user: number) => createPushBrowser(api, user);
const subscribed = async (user: number) => {
  const browser = createBrowser(user);
  expect((await browser.subscribe()).status).toBe(200);
  return browser;
};
/** Pushes leave after the answer. */
const settle = () => Bun.sleep(40);
const openChat = async (from: number, to: number): Promise<number> => (await api.call(from, "POST", "/api/conversations", { userId: to })).body.id;
const send = (from: number, chat: number, body: object) => api.call(from, "POST", `/api/conversations/${chat}/messages`, body);
const stored = () => api.db.query<{ n: number }, []>("SELECT count(*) AS n FROM push_subscriptions").get()!.n;

describe("subscribing", () => {
  test("needs the key of the server, which stays the same", async () => {
    const user = api.addUser();
    const { publicKey } = (await api.call(user, "GET", "/api/push/key")).body;
    expect(Buffer.from(publicKey, "base64url").length).toBe(65);
    expect((await api.call(user, "GET", "/api/push/key")).body).toEqual({ publicKey });
    expect((await api.call(null, "GET", "/api/push/key")).status).toBe(401);
  });

  test("refuses other addresses and broken keys", async () => {
    const { call, subscription } = createBrowser(api.addUser());
    const fields = async (change: object) => (await call("PUT", "/api/push/subscription", { ...subscription, ...change })).body.fields;
    const { keys } = subscription;
    for (const endpoint of ["https://127.0.0.1/x", "http://fcm.googleapis.com/x", "https://evil.test/", 5]) expect(await fields({ endpoint })).toEqual({ endpoint: "invalid" });
    expect(await fields({ endpoint: undefined })).toEqual({ endpoint: "required" });
    expect(await fields({ keys: undefined })).toEqual({ keys: "required" });
    const notOnCurve = Buffer.concat([Buffer.of(4), Buffer.alloc(64, 1)]).toString("base64url");
    for (const broken of [{ ...keys, auth: "AAAA" }, { ...keys, p256dh: "AAAA" }, { ...keys, p256dh: notOnCurve }, { ...keys, auth: 5 }, "x", []]) {
      expect(await fields({ keys: broken })).toEqual({ keys: "invalid" });
    }
    expect(stored()).toBe(0);
  });

  test("ends with the session, on request, or when the push service says so", async () => {
    const user = api.addUser();
    const [first, second, third] = [await subscribed(user), await subscribed(user), await subscribed(user)];
    await second.subscribe();
    expect(stored()).toBe(3);
    await first.call("DELETE", "/api/session");
    expect(stored()).toBe(2);
    await createBrowser(api.addUser()).call("DELETE", "/api/push/subscription", { endpoint: second.subscription.endpoint });
    expect(stored()).toBe(2); // not theirs
    await second.call("DELETE", "/api/push/subscription", { endpoint: second.subscription.endpoint });
    expect(stored()).toBe(1);

    const friend = api.addUser();
    const chat = await openChat(friend, user);
    for (const [status, left] of [[201, 1], [500, 1], [429, 1], [410, 0]]) {
      api.pushes.status = status;
      expect((await send(friend, chat, { text: "hello" })).status).toBe(201);
      await settle();
      expect([status, stored()]).toEqual([status, left]);
    }
    expect(third.received().length).toBe(4);
  });

  test("an expired session gets nothing any more", async () => {
    const [user, friend] = [api.addUser(), api.addUser()];
    const browser = await subscribed(user);
    api.db.query("UPDATE sessions SET expires_at = 1 WHERE user_id = ?").run(user);
    await send(friend, await openChat(friend, user), { text: "secret" });
    await settle();
    expect(browser.received()).toEqual([]);
  });

  test("a shared browser follows whoever signed in last, but nobody can take over a foreign address", async () => {
    const [first, second, thief] = [api.addUser(), api.addUser(), api.addUser()];
    const browser = await subscribed(first);
    expect((await createBrowser(second).call("PUT", "/api/push/subscription", browser.subscription)).status).toBe(200);
    expect(api.db.query("SELECT user_id FROM push_subscriptions").values()).toEqual([[second]]);
    const { call, subscription } = createBrowser(thief);
    expect((await call("PUT", "/api/push/subscription", { ...subscription, endpoint: browser.subscription.endpoint })).body.fields).toEqual({ endpoint: "taken" });
    expect(api.db.query("SELECT user_id FROM push_subscriptions").values()).toEqual([[second]]);
  });

  test("keeps the ten latest browsers", async () => {
    const user = api.addUser();
    const browsers = [];
    for (let i = 0; i < 12; i++) browsers.push(await subscribed(user));
    const left = api.db.query<{ endpoint: string }, []>("SELECT endpoint FROM push_subscriptions ORDER BY id").all().map((r) => r.endpoint);
    expect(left).toEqual(browsers.slice(2).map((b) => b.subscription.endpoint));
  });
});

describe("messages", () => {
  test("reach everyone who is not looking", async () => {
    const [ani, budi] = [api.addUser("Ani", { avatar_url: "/ani.svg" }), api.addUser("Budi")];
    const [phone, laptop, own] = [await subscribed(budi), await subscribed(budi), await subscribed(ani)];
    const chat = await openChat(ani, budi);
    await send(ani, chat, { text: "Hello\n  Budi" });
    await settle();
    const payload = { title: "Ani", body: "Hello Budi", iconUrl: "/ani.svg", href: `/messages/${chat}`, tag: `conversation-${chat}`, badgeCount: 1 };
    expect([phone.received(), laptop.received(), own.received()]).toEqual([[payload], [payload], []]);
    const { headers, body } = api.pushes.sent[0];
    expect(headers).toMatchObject({ "Content-Encoding": "aes128gcm", "TTL": "86400", "Urgency": "high" });
    expect(headers.Topic).toMatch(/^[\w-]{32}$/);
    expect(headers.Authorization).toStartWith("vapid t=");
    // The push service sees neither the words nor the names.
    expect(body.includes("Hello")).toBe(false);
    expect(JSON.stringify(headers)).not.toContain("Ani");
  });

  test("say what was sent when there are no words, and who wrote in a group", async () => {
    const [ani, budi] = [api.addUser("Ani"), api.addUser("Budi")];
    const browser = await subscribed(budi);
    const chat = await openChat(ani, budi);
    const group = api.insert("conversations", { name: "Book club", created_at: 1 });
    for (const user_id of [ani, budi]) api.insert("conversation_members", { conversation_id: group, user_id });
    const add = (kind: string, file_name: string | null = null) => api.insert("media", { owner_id: ani, kind, url: `/m/${kind}`, width: 0, height: 0, created_at: 1, file_name });
    const bodies = async (to: number, ...messages: object[]) => {
      api.pushes.sent.length = 0;
      for (const message of messages) {
        await send(ani, to, message);
        await settle();
      }
      return browser.received().map((p: any) => `${p.title}|${p.body}`);
    };
    expect(await bodies(chat, { text: "", mediaId: add("image") }, { text: "", mediaId: add("video") }, { text: "", mediaId: add("audio") }, { text: "", mediaId: add("file", "a.pdf") }))
      .toEqual(["Ani|Sent a photo", "Ani|Sent a video", "Ani|Sent a voice message", "Ani|Sent the file a.pdf"]);
    expect(await bodies(group, { text: "Tomorrow then" }, { text: "", mediaId: add("audio") }, { text: "😀".repeat(500) }))
      .toEqual(["Book club|Ani: Tomorrow then", "Book club|Ani sent a voice message", `Book club|Ani: ${"😀".repeat(154)}…`]);
  });

  test("stay away from people with a visible tab", async () => {
    const [ani, budi] = [api.addUser(), api.addUser()];
    const browser = await subscribed(budi);
    const chat = await openChat(ani, budi);
    const pushed = async () => {
      api.pushes.sent.length = 0;
      await send(ani, chat, { text: "hello" });
      await settle();
      return browser.received().length;
    };
    const visibility = async (tab: { socket: WebSocket }, isVisible: unknown) => {
      tab.socket.send(JSON.stringify({ type: "visibility", isVisible }));
      await Bun.sleep(10);
    };
    expect(await pushed()).toBe(1);
    const [first, second] = [await api.connect(budi), await api.connect(budi)];
    expect(await pushed()).toBe(0);
    await visibility(first, false);
    expect(await pushed()).toBe(0); // the other tab is still in front
    await visibility(second, false);
    expect(await pushed()).toBe(1);
    await visibility(second, "yes");
    expect(await pushed()).toBe(1);
    await visibility(first, true);
    expect(await pushed()).toBe(0);
    first.socket.close();
    await Bun.sleep(20);
    expect(await pushed()).toBe(1);
    second.socket.close();
  });

  test("sent again with the same key ring once", async () => {
    const [ani, budi] = [api.addUser(), api.addUser()];
    const browser = await subscribed(budi);
    const chat = await openChat(ani, budi);
    for (let i = 0; i < 3; i++) await send(ani, chat, { text: "hello", clientKey: "a" });
    await settle();
    expect(browser.received().length).toBe(1);
  });

  test("a slow or broken push service does not touch the request", async () => {
    const [ani, budi] = [api.addUser(), api.addUser()];
    await subscribed(budi);
    const chat = await openChat(ani, budi);
    api.pushes.answer = () => new Promise(() => {});
    expect((await send(ani, chat, { text: "1" })).status).toBe(201);
    await settle();
    api.pushes.answer = () => Promise.reject(new Error("network down"));
    expect((await send(ani, chat, { text: "2" })).status).toBe(201);
    await settle();
    expect(api.pushes.sent.length).toBe(2);
    expect(stored()).toBe(1);
  });
});

describe("notifications", () => {
  test("say who did what", async () => {
    const [ani, budi, citra] = [api.addUser("Ani"), api.addUser("Budi"), api.addUser("Citra")];
    const browser = await subscribed(ani);
    const post = api.addPost(ani, { text: "A bright morning" });
    await api.call(budi, "PUT", `/api/friends/${ani}`);
    await settle();
    await api.call(budi, "PUT", `/api/posts/${post}/reaction`, { kind: "like" });
    await settle();
    await api.call(citra, "PUT", `/api/posts/${post}/reaction`, { kind: "love" });
    await settle();
    await api.call(budi, "POST", `/api/posts/${post}/comments`, { text: "Agreed!" });
    await settle();
    expect(browser.received().map((p: any) => [p.title, p.body, p.tag])).toEqual([
      ["Budi", "Sent you a friend request", expect.stringMatching(/^friend_request-\/budi/)],
      ["Budi", "Liked your post: “A bright morning”", `post_reaction-/posts/${post}`],
      ["Citra and 1 other person", "Reacted to your post: “A bright morning”", `post_reaction-/posts/${post}`],
      ["Budi", "Commented on your post: “Agreed!”", `post_comment-/posts/${post}`],
    ]);
    expect(api.pushes.sent.every((p) => p.headers.Urgency === "normal")).toBe(true);
  });

  test("come in the language of the browser they are for", async () => {
    const [ani, budi] = [api.addUser("Ani"), api.addUser("Budi")];
    const [english, other] = [createBrowser(ani), createBrowser(ani)];
    await english.subscribe();
    const subscribe = (more: object) => other.call("PUT", "/api/push/subscription", { ...other.subscription, ...more });
    expect((await subscribe({ language: "xx" })).body.fields).toEqual({ language: "invalid" });
    expect((await subscribe({ language: "id" })).status).toBe(200);
    // What the service worker sends when the browser replaced the subscription. It does not know the language.
    expect((await subscribe({})).status).toBe(200);
    const post = api.addPost(ani);
    await api.call(budi, "PUT", `/api/posts/${post}/reaction`, { kind: "like" });
    await settle();
    const news = (browser: typeof english) => browser.received().map((p: any) => [p.body.split(":")[0], p.href, p.tag]);
    expect(news(english)).toEqual([["Liked your post", `/posts/${post}`, `post_reaction-/posts/${post}`]]);
    expect(news(other)).toEqual([[indonesian.notifications.post_like, `/id/posts/${post}`, `post_reaction-/posts/${post}`]]);
    const chat = await openChat(budi, ani);
    await send(budi, chat, { text: "Hello" });
    await settle();
    expect([english, other].map((browser) => browser.received().at(-1).href)).toEqual([`/messages/${chat}`, `/id/messages/${chat}`]);
  });

  test("never mention posts the receiver may not see", async () => {
    const [ani, budi, citra] = [api.addUser("Ani"), api.addUser("Budi"), api.addUser("Citra")];
    api.befriend(ani, budi);
    api.befriend(ani, citra);
    const browser = await subscribed(citra);
    const post = api.addPost(ani, { audience: "friends", text: "Friends only" });
    const comment = (await api.call(citra, "POST", `/api/posts/${post}/comments`, { text: "Hi" })).body.id;
    api.db.query("DELETE FROM friendships WHERE user_a = ? AND user_b = ?").run(Math.min(ani, citra), Math.max(ani, citra));
    await api.call(budi, "POST", `/api/posts/${post}/comments`, { text: "Secret", parentId: comment });
    await settle();
    expect(browser.received()).toEqual([]);
  });
});

test("the way out does not follow redirects", async () => {
  const visited: string[] = [];
  const server = Bun.serve({
    port: 0,
    fetch: async (request) => {
      visited.push(`${request.method} ${new URL(request.url).pathname} ${request.headers.get("TTL")} ${await request.text()}`);
      return new Response(null, { status: 307, headers: { Location: "/inside" } });
    },
  });
  try {
    expect(await sendToPushService({ endpoint: new URL("/push", server.url).href, headers: { TTL: "5" }, body: Buffer.from("body") })).toBe(307);
    expect(visited).toEqual(["POST /push 5 body"]);
  } finally {
    server.stop(true);
  }
});

test("the queue works on a few things at a time and drops what does not fit", async () => {
  const enqueue = createQueue({ concurrency: 2, capacity: 5 });
  let [running, most, done] = [0, 0, 0];
  for (let i = 0; i < 9; i++) {
    enqueue(async () => {
      most = Math.max(most, ++running);
      await Bun.sleep(2);
      running--;
      done++;
      if (i === 1) throw new Error("failed (on purpose, by the test)");
    });
  }
  expect(done).toBe(0);
  await Bun.sleep(40);
  expect([most, done]).toEqual([2, 5]);
});
