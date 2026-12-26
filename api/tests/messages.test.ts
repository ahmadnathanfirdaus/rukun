import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { createMessageRepository } from "../src/contexts/messages/repository.ts";
import { createMessageService } from "../src/contexts/messages/service.ts";
import { createCounts } from "../src/contexts/notifications/counts.ts";
import { createAppEvents } from "../src/shared/app-events.ts";
import type { RealtimeHub } from "../src/shared/realtime/hub.ts";
import { loadPeople } from "../src/shared/people.ts";
import { createTestApi, type TestApi } from "./support.ts";

let api: TestApi;
beforeAll(() => { api = createTestApi(); });
afterAll(() => api.stop());

/** Waits until the condition holds, so tests do not depend on fixed delays. */
const until = async (condition: () => boolean) => {
  const deadline = Date.now() + 2000;
  while (!condition()) {
    if (Date.now() > deadline) throw new Error("Did not happen within 2 seconds");
    await Bun.sleep(5);
  }
};
const ofType = (events: any[], type: string) => events.filter((e) => e.type === type);
const openChat = async (from: number, to: number): Promise<number> => (await api.call(from, "POST", "/api/conversations", { userId: to })).body.id;
const send = (from: number, chat: number, text: string) => api.call(from, "POST", `/api/conversations/${chat}/messages`, { text });
const addGroupChat = (name: string, ...members: number[]): number => {
  const id = api.insert("conversations", { name, created_at: Date.now() });
  for (const user_id of members) api.insert("conversation_members", { conversation_id: id, user_id });
  return id;
};

describe("conversations", () => {
  test("two people share one direct chat, whoever opens it", async () => {
    const [ani, budi] = [api.addUser("Ani"), api.addUser("Budi")];
    const first = await api.call(ani, "POST", "/api/conversations", { userId: budi });
    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({ isGroup: false, title: "Budi", lastMessage: null, unreadCount: 0 });
    expect(first.body.others.map((p: any) => p.id)).toEqual([budi]);
    expect(await openChat(budi, ani)).toBe(first.body.id);
    expect(await openChat(ani, budi)).toBe(first.body.id);
  });

  test("hiding takes a chat off the list and the badge until something new is said, and can be undone", async () => {
    const [ani, budi] = [api.addUser(), api.addUser()];
    const chat = await openChat(ani, budi);
    const hide = (user: number, method: "PUT" | "DELETE") => api.call(user, method, `/api/conversations/${chat}/hidden`);
    const listOf = async (user: number) => (await api.call(user, "GET", "/api/conversations")).body.items.map((c: any) => c.id);
    const unreadOf = async (user: number) => (await api.call(user, "GET", "/api/counts")).body.messages;
    const isHidden = async (user: number) => (await api.call(user, "GET", `/api/conversations/${chat}`)).body.isHidden;
    await send(ani, chat, "1");
    const tab = await api.connect(budi);
    expect((await hide(budi, "PUT")).status).toBe(200);
    expect([await listOf(budi), await unreadOf(budi), await isHidden(budi)]).toEqual([[], 0, true]);
    await until(() => ofType(tab.events, "counts").some((e) => e.counts.messages === 0));
    // Only for the one who did it, and nothing counts as read.
    expect([await listOf(ani), await isHidden(ani)]).toEqual([[chat], false]);
    expect((await api.call(ani, "GET", `/api/conversations/${chat}/messages`)).body.items[0].isRead).toBe(false);

    await hide(budi, "DELETE");
    expect([await listOf(budi), await unreadOf(budi), await isHidden(budi)]).toEqual([[chat], 1, false]);
    await hide(budi, "PUT");
    await send(ani, chat, "2");
    expect([await listOf(budi), await unreadOf(budi), await isHidden(budi)]).toEqual([[chat], 1, false]);
    expect((await hide(api.addUser(), "PUT")).status).toBe(404);
    tab.socket.close();
  });

  test("rejects oneself, unknown people and broken ids", async () => {
    const ani = api.addUser();
    const open = (body: unknown) => api.call(ani, "POST", "/api/conversations", body);
    expect((await open({ userId: ani })).body.fields).toEqual({ userId: "invalid" });
    expect((await open({})).body.fields).toEqual({ userId: "required" });
    expect((await open({ userId: "x" })).status).toBe(422);
    expect((await open({ userId: 999_999 })).status).toBe(404);
  });

  test("lists chats with messages only, latest first, page by page", async () => {
    const me = api.addUser();
    const people = [1, 2, 3].map((n) => api.addUser(`Friend ${n}`));
    const chats: number[] = [];
    for (const person of people) chats.push(await openChat(me, person));
    expect((await api.call(me, "GET", "/api/conversations")).body.items).toEqual([]);

    await send(people[0], chats[0], "a");
    await send(people[2], chats[2], "b");
    await send(people[0], chats[0], "c");
    const first = (await api.call(me, "GET", "/api/conversations?limit=1")).body;
    expect(first.items).toMatchObject([{ id: chats[0], unreadCount: 2, lastMessage: { text: "c" } }]);
    const second = (await api.call(me, "GET", `/api/conversations?limit=1&cursor=${first.nextCursor}`)).body;
    expect(second.items.map((c: any) => c.id)).toEqual([chats[2]]);
    expect(second.nextCursor).toBeNull();
  });

  test("outsiders get 404 everywhere", async () => {
    const [ani, budi, citra] = [api.addUser(), api.addUser(), api.addUser()];
    const chat = await openChat(ani, budi);
    for (const [method, path, body] of [
      ["GET", ""], ["GET", "/messages"], ["POST", "/messages", { text: "hi" }], ["PUT", "/read"],
    ] as const) expect((await api.call(citra, method, `/api/conversations/${chat}${path}`, body)).status).toBe(404);
    expect((await api.call(ani, "GET", "/api/conversations/abc")).status).toBe(404);
    expect((await api.call(null, "GET", "/api/conversations")).status).toBe(401);
  });

  test("group chats show their name and everyone else", async () => {
    const [ani, budi, citra] = [api.addUser(), api.addUser(), api.addUser()];
    const chat = addGroupChat("Panitia", ani, budi, citra);
    const { body } = await api.call(ani, "GET", `/api/conversations/${chat}`);
    expect(body).toMatchObject({ isGroup: true, title: "Panitia" });
    expect(body.others.map((p: any) => p.id).sort()).toEqual([budi, citra].sort());
  });
});

describe("messages", () => {
  test("are stored trimmed and come back newest first with stable pages", async () => {
    const [ani, budi] = [api.addUser(), api.addUser()];
    const chat = await openChat(ani, budi);
    const sent = await send(ani, chat, "  satu  ");
    expect(sent.status).toBe(201);
    expect(sent.body).toMatchObject({ conversationId: chat, senderId: ani, text: "satu", mediaUrl: null, isRead: false });
    await send(budi, chat, "dua");
    await send(ani, chat, "tiga");

    const first = (await api.call(ani, "GET", `/api/conversations/${chat}/messages?limit=2`)).body;
    expect(first.items.map((m: any) => m.text)).toEqual(["tiga", "dua"]);
    await send(budi, chat, "empat");
    const second = (await api.call(ani, "GET", `/api/conversations/${chat}/messages?limit=2&cursor=${first.nextCursor}`)).body;
    expect(second.items.map((m: any) => m.text)).toEqual(["satu"]);
    expect(second.nextCursor).toBeNull();
  });

  test("need text of at most 4000 characters or an own file", async () => {
    const [ani, budi] = [api.addUser(), api.addUser()];
    const chat = await openChat(ani, budi);
    const post = (body: unknown) => api.call(ani, "POST", `/api/conversations/${chat}/messages`, body);
    const addMedia = (owner_id: number, kind = "image") =>
      api.insert("media", { owner_id, kind, url: `/media/${kind}.png`, width: 1, height: 1, created_at: 1 });

    expect((await post({ text: "  " })).body.fields).toEqual({ text: "required" });
    expect((await post({ text: "a".repeat(4001) })).body.fields).toEqual({ text: "too_long" });
    expect((await post({ text: "a".repeat(4000) })).status).toBe(201);
    expect((await post({ mediaId: addMedia(budi) })).body.fields).toEqual({ mediaId: "invalid" });
    const picture = await post({ text: "", mediaId: addMedia(ani) });
    expect(picture.status).toBe(201);
    expect(picture.body).toMatchObject({ text: "", mediaUrl: "/media/image.png", media: { kind: "image", url: "/media/image.png" } });
    for (const kind of ["video", "audio", "file"]) {
      expect((await post({ mediaId: addMedia(ani, kind) })).body).toMatchObject({ mediaUrl: null, media: { kind, url: `/media/${kind}.png` } });
    }
    const listed = (await api.call(budi, "GET", `/api/conversations/${chat}/messages?limit=2`)).body.items;
    expect(listed.map((m: any) => m.media.kind)).toEqual(["file", "audio"]);
    expect((await api.call(budi, "GET", `/api/conversations/${chat}`)).body.lastMessage.media.kind).toBe("file");
  });

  test("sent again with the same key arrive once", async () => {
    const [ani, budi] = [api.addUser(), api.addUser()];
    const [chat, other] = [await openChat(ani, budi), await openChat(ani, api.addUser())];
    const tab = await api.connect(budi);
    const post = (from: number, to: number, body: unknown) => api.call(from, "POST", `/api/conversations/${to}/messages`, body);
    const first = await post(ani, chat, { text: "hello", clientKey: "abc" });
    const [again, changed] = await Promise.all(["hello", "other"].map((text) => post(ani, chat, { text, clientKey: "abc" })));
    expect(again).toMatchObject({ status: 201, body: first.body });
    expect(changed.body).toEqual(first.body);
    // The key belongs to one person in one conversation.
    expect((await post(budi, chat, { text: "hi", clientKey: "abc" })).body.id).not.toBe(first.body.id);
    expect((await post(ani, other, { text: "hi", clientKey: "abc" })).body.id).not.toBe(first.body.id);
    expect((await post(ani, chat, { text: "hello" })).body.id).not.toBe(first.body.id);
    for (const clientKey of ["", "a".repeat(101), 5]) expect((await post(ani, chat, { text: "x", clientKey })).status).toBe(422);
    await until(() => ofType(tab.events, "message.new").length === 3);
    expect(ofType(tab.events, "message.new").map((e) => e.message.text)).toEqual(["hello", "hi", "hello"]);
    tab.socket.close();
  });

  test("count as read once everyone else has read them", async () => {
    const [ani, budi, citra] = [api.addUser(), api.addUser(), api.addUser()];
    const chat = addGroupChat("Bertiga", ani, budi, citra);
    await send(ani, chat, "hello");
    const isRead = async () => (await api.call(ani, "GET", `/api/conversations/${chat}/messages`)).body.items[0].isRead;
    await api.call(budi, "PUT", `/api/conversations/${chat}/read`);
    expect(await isRead()).toBe(false);
    await api.call(citra, "PUT", `/api/conversations/${chat}/read`);
    expect(await isRead()).toBe(true);
  });

  test("unread numbers count conversations, and answering clears them", async () => {
    const [ani, budi, citra] = [api.addUser(), api.addUser(), api.addUser()];
    const chat = await openChat(ani, budi);
    await send(budi, chat, "1");
    await send(budi, chat, "2");
    await send(citra, await openChat(citra, ani), "3");
    const unread = async () => (await api.call(ani, "GET", "/api/counts")).body.messages;
    expect(await unread()).toBe(2);
    await send(ani, chat, "reply");
    expect(await unread()).toBe(1);
    expect((await api.call(budi, "GET", "/api/counts")).body.messages).toBe(1);
  });
});

describe("realtime", () => {
  test("new messages reach every tab of every member, with fresh counts", async () => {
    const [ani, budi, citra] = [api.addUser(), api.addUser(), api.addUser()];
    const chat = await openChat(ani, budi);
    const tabs = await Promise.all([ani, ani, budi, citra].map(api.connect));
    await send(ani, chat, "hello");
    await until(() => tabs.slice(0, 3).every((t) => ofType(t.events, "message.new").length === 1) && ofType(tabs[2].events, "counts").length === 1);
    expect(ofType(tabs[2].events, "message.new")[0].message).toMatchObject({ conversationId: chat, text: "hello", isRead: false });
    expect(ofType(tabs[2].events, "counts")[0].counts).toEqual({ messages: 1, notifications: 0, friendRequests: 0 });
    expect(ofType(tabs[0].events, "message.read")).toEqual([]);
    expect(tabs[3].events).toEqual([]);
    tabs.forEach((t) => t.socket.close());
  });

  test("reading tells the others once", async () => {
    const [ani, budi] = [api.addUser(), api.addUser()];
    const chat = await openChat(ani, budi);
    await send(ani, chat, "hello");
    const [a, b] = [await api.connect(ani), await api.connect(budi)];
    await api.call(budi, "PUT", `/api/conversations/${chat}/read`);
    await api.call(budi, "PUT", `/api/conversations/${chat}/read`);
    await until(() => a.events.length > 0 && b.events.length > 0);
    await Bun.sleep(30);
    expect(a.events).toEqual([{ type: "message.read", conversationId: chat, readerId: budi }]);
    expect(b.events).toEqual([{ type: "counts", counts: { messages: 0, notifications: 0, friendRequests: 0 } }]);
    a.socket.close();
    b.socket.close();
  });

  test("answering also tells the others that their messages were read", async () => {
    const [ani, budi] = [api.addUser(), api.addUser()];
    const chat = await openChat(ani, budi);
    await send(ani, chat, "hello");
    const a = await api.connect(ani);
    await send(budi, chat, "hi");
    await until(() => ofType(a.events, "message.read").length === 1);
    a.socket.close();
  });

  test("typing is relayed to members only", async () => {
    const [ani, budi, citra] = [api.addUser(), api.addUser(), api.addUser()];
    const chat = await openChat(ani, budi);
    const [a, b, c] = [await api.connect(ani), await api.connect(budi), await api.connect(citra)];
    const signal = JSON.stringify({ type: "message.typing", conversationId: chat });
    c.socket.send(signal);
    a.socket.send("not json");
    a.socket.send(signal);
    a.socket.send(signal);
    await until(() => b.events.length > 0);
    await Bun.sleep(30);
    expect(b.events).toEqual([{ type: "message.typing", conversationId: chat, userId: ani }]);
    expect(a.events).toEqual([]);
    [a, b, c].forEach((t) => t.socket.close());
  });

  test("typing passes at most once a second per person and chat", async () => {
    const [ani, budi, citra] = [api.addUser(), api.addUser(), api.addUser()];
    const [first, second] = [await openChat(ani, budi), await openChat(ani, citra)];
    const sent: unknown[] = [];
    let time = 10_000;
    const realtime = { send: (_: number[], event: unknown) => sent.push(event), isConnected: () => false } as unknown as RealtimeHub;
    const service = createMessageService({
      db: api.db, repository: createMessageRepository(api.db), counts: createCounts(api.db, realtime), events: createAppEvents(), realtime, now: () => time,
    });
    service.typing(ani, first);
    service.typing(ani, second);
    service.typing(budi, first);
    time += 999;
    service.typing(ani, first);
    expect(sent.length).toBe(3);
    time += 1;
    service.typing(ani, first);
    expect(sent.length).toBe(4);
  });

  test("friends hear when someone comes online and leaves, and lists agree at once", async () => {
    const [ani, budi, citra] = [api.addUser(), api.addUser(), api.addUser()];
    api.befriend(ani, budi);
    const [b, c] = [await api.connect(budi), await api.connect(citra)];
    const [tab, otherTab] = [await api.connect(ani), await api.connect(ani)];
    await until(() => b.events.length === 1);
    expect(b.events[0]).toEqual({ type: "presence", userId: ani, isOnline: true });
    tab.socket.close();
    await Bun.sleep(30);
    expect(b.events.length).toBe(1);

    api.db.query("UPDATE users SET last_seen_at = 0 WHERE id = ?").run(ani);
    otherTab.socket.close();
    await until(() => b.events.length === 2);
    expect(b.events[1]).toEqual({ type: "presence", userId: ani, isOnline: false });
    expect(loadPeople(api.db, [ani]).get(ani)!.isOnline).toBe(false);
    expect(c.events).toEqual([]);
    b.socket.close();
    c.socket.close();
  });
});

describe("group chats", () => {
  test("start with friends only", async () => {
    const [me, ani, budi, stranger] = [api.addUser(), api.addUser("Ani"), api.addUser("Budi"), api.addUser()];
    api.befriend(me, ani);
    api.befriend(me, budi);
    const start = (body: unknown) => api.call(me, "POST", "/api/conversations", body);
    const { status, body } = await start({ name: "Rencana piknik", userIds: [ani, budi, me] });
    expect(status).toBe(201);
    expect(body).toMatchObject({ isGroup: true, title: "Rencana piknik", lastMessage: null });
    expect(body.others.map((p: any) => p.id).sort()).toEqual([ani, budi].sort());
    expect((await api.call(ani, "POST", `/api/conversations/${body.id}/messages`, { text: "Ikut!" })).status).toBe(201);
    expect((await api.call(stranger, "GET", `/api/conversations/${body.id}`)).status).toBe(404);

    expect((await start({ name: "x", userIds: [ani, stranger] })).body.fields).toEqual({ userIds: "invalid" });
    expect((await start({ name: "", userIds: [ani] })).body.fields).toEqual({ userIds: "too_short" });
    // Without a name, everybody sees the others.
    const unnamed = (await start({ userIds: [ani, budi] })).body;
    expect(unnamed.title.split(", ").sort()).toEqual(["Ani", "Budi"].map((name) => unnamed.others.find((p: any) => p.name.startsWith(name)).name));
    expect((await start({ name: "x", userIds: [me] })).body.fields).toEqual({ userIds: "required" });
  });
});
