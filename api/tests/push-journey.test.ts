import { afterAll, beforeAll, expect, test } from "bun:test";
import { sendToPushService } from "../src/contexts/push/transport.ts";
import { createPushBrowser } from "./push-browser.ts";
import { createTestApi, type TestApi } from "./support.ts";

let api: TestApi;
/** What reached the push service over real HTTP, and what it answers. */
const service = { arrived: [] as { path: string; headers: Headers; body: Buffer }[], status: 201 };
const pushService = Bun.serve({
  port: 0,
  fetch: async (request) => {
    service.arrived.push({ path: new URL(request.url).pathname, headers: request.headers, body: Buffer.from(await request.arrayBuffer()) });
    return new Response(null, { status: service.status });
  },
});
beforeAll(() => {
  api = createTestApi();
  // Only the address changes, because the API talks to well-known push services over HTTPS alone.
  api.pushes.answer = () => {
    const request = api.pushes.sent.at(-1)!;
    return sendToPushService({ ...request, endpoint: new URL(new URL(request.endpoint).pathname, pushService.url).href });
  };
});
afterAll(() => {
  api.stop();
  void pushService.stop(true);
});
const settle = () => Bun.sleep(60);

test("from subscribing to the notification, and until the browser is gone", async () => {
  const [ani, budi] = [api.addUser("Ani", { avatar_url: "/ani.svg" }), api.addUser("Budi")];
  const chat = (await api.call(ani, "POST", "/api/conversations", { userId: budi })).body.id;
  const send = async (text: string) => {
    await api.call(ani, "POST", `/api/conversations/${chat}/messages`, { text });
    await settle();
  };
  const phone = createPushBrowser(api, budi);
  const { publicKey } = (await phone.call("GET", "/api/push/key")).body;
  expect((await phone.subscribe()).status).toBe(200);

  const tab = await api.connect(budi);
  await send("seen on the page");
  expect(service.arrived).toEqual([]);

  tab.socket.send(JSON.stringify({ type: "visibility", isVisible: false }));
  await Bun.sleep(10);
  await send("are you there?");
  expect(service.arrived.length).toBe(1);
  const [{ path, headers, body }] = service.arrived;
  expect(path).toBe(new URL(phone.subscription.endpoint).pathname);
  expect([headers.get("Content-Encoding"), headers.get("Authorization")]).toEqual(["aes128gcm", expect.stringContaining(`k=${publicKey}`)]);
  expect(body.includes("are you there?")).toBe(false);
  expect(phone.read(body)).toEqual({
    title: "Ani", body: "are you there?", iconUrl: "/ani.svg", href: `/messages/${chat}`, tag: `conversation-${chat}`, badgeCount: 1,
  });

  // The browser threw its subscription away, so it is asked once more and then never again.
  service.status = 410;
  await send("anyone?");
  await send("hello?");
  expect(service.arrived.length).toBe(2);
  expect(api.db.query("SELECT count(*) FROM push_subscriptions").values()).toEqual([[0]]);
  tab.socket.close();
});

test("the number on the icon counts chats and notifications of the receiver", async () => {
  service.status = 201;
  const [ani, budi, citra] = [api.addUser("Ani"), api.addUser("Budi"), api.addUser("Citra")];
  const phone = createPushBrowser(api, budi);
  await phone.subscribe();
  const numbers = () => phone.received().map((p: { badgeCount: number }) => p.badgeCount);
  const post = api.addPost(budi);
  for (const from of [ani, ani, citra]) {
    const chat = (await api.call(from, "POST", "/api/conversations", { userId: budi })).body.id;
    await api.call(from, "POST", `/api/conversations/${chat}/messages`, { text: "hello" });
    await settle();
  }
  await api.call(ani, "PUT", `/api/posts/${post}/reaction`, { kind: "like" });
  await settle();
  expect(numbers()).toEqual([1, 1, 2, 3]);
});
