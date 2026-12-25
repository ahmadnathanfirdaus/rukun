import { afterAll, describe, expect, test } from "bun:test";
import { SESSION_COOKIE } from "../src/contexts/accounts/sessions.ts";
import { parseCursor, toPage } from "../src/shared/http/cursor.ts";
import { open, patient, toBunRoutes } from "../src/shared/http/endpoint.ts";
import { clientKey } from "../src/shared/http/client-key.ts";
import { createTestApi } from "./support.ts";

const api = createTestApi();
afterAll(() => api.stop());

describe("kernel", () => {
  test("answers health checks and unknown paths", async () => {
    expect(await api.call(null, "GET", "/health")).toMatchObject({ status: 200, body: { status: "ok" } });
    expect((await api.call(null, "GET", "/nope")).status).toBe(404);
  });

  test("only accepts sockets of signed-in people", async () => {
    expect((await api.call(null, "GET", "/ws")).status).toBe(401);
    const { socket } = await api.connect(api.addUser());
    expect(socket.readyState).toBe(WebSocket.OPEN);
    socket.close();
  });

  test("refuses sockets that another site opens", async () => {
    const cookie = `${SESSION_COOKIE}=${api.sessions.start(api.addUser())}`;
    const open = async (origin: string): Promise<number> => (await fetch(new URL("/ws", api.server.url), {
      headers: {
        Cookie: cookie, Origin: origin, Upgrade: "websocket", Connection: "Upgrade", "Sec-WebSocket-Version": "13", "Sec-WebSocket-Key": "dGhlIHNhbXBsZSBub25jZQ==",
      },
    })).status;
    for (const origin of ["https://evil.test", "http://other.localhost", "null"]) expect([origin, await open(origin)]).toEqual([origin, 403]);

    const socket = new WebSocket(new URL("/ws", api.server.url).href.replace("http", "ws"), { headers: { Cookie: cookie, Origin: api.server.url.origin } } as never);
    await new Promise((done, fail) => { socket.onopen = done; socket.onerror = fail; });
    socket.close();
  });

  test("answers are never stored or taken for something else", async () => {
    const user = api.addUser();
    const answers = [
      await api.call(user, "GET", "/api/me"), await api.call(user, "GET", "/api/posts/999999"), await api.call(null, "GET", "/api/me"),
      await api.call(null, "GET", "/nope"), await api.call(user, "POST", "/api/groups", {}),
    ];
    for (const { status, headers } of answers) {
      expect([status, headers.get("Cache-Control"), headers.get("X-Content-Type-Options")]).toEqual([status, "no-store", "nosniff"]);
    }
    expect((await api.call(null, "GET", "/media/generated/avatar/1.svg")).headers.get("Cache-Control")).toStartWith("public");
  });

  test("closes live connections when signing out", async () => {
    const user = api.addUser();
    const { socket } = await api.connect(user);
    const closed = new Promise<number>((done) => { socket.onclose = (e) => done(e.code); });
    await api.call(user, "DELETE", "/api/session");
    expect(await closed).toBe(4001);
  });

  test("pages with a cursor until the end", () => {
    const rows = [{ at: 3, id: 9 }, { at: 3, id: 8 }, { at: 1, id: 1 }];
    const first = toPage(rows, 2, (r) => r, (r) => r.map((x) => x.id));
    expect(first).toEqual({ items: [9, 8], nextCursor: "3_8" });
    expect(parseCursor(first.nextCursor)).toEqual({ at: 3, id: 8 });
    expect(toPage(rows, 3, (r) => r, (r) => r).nextCursor).toBeNull();
    expect(parseCursor("broken")).toBeNull();
  });
});

describe("silence on a connection", () => {
  test("is allowed for longer where files travel, but only for people who are signed in", async () => {
    const waits: [string, number][] = [];
    const answer = async (path: string, viewer: number | null) => {
      const table = toBunRoutes([{ "GET /file": patient(() => null), "GET /plain": () => null, "GET /open": open(() => null) }], () => viewer);
      const server = { requestIP: () => null, timeout: (_: Request, seconds: number) => waits.push([path, seconds]) };
      return (await table[path].GET!(new Request(`http://localhost${path}`) as never, server as never)).status;
    };
    expect([await answer("/file", null), await answer("/plain", 1), await answer("/open", 1), waits]).toEqual([401, 200, 200, []]);
    expect([await answer("/file", 1), waits]).toEqual([200, [["/file", 240]]]);
  });

  test("files, pictures, and parts of uploads are such places", async () => {
    const source = await Promise.all(["handler.ts", "uploads/handler.ts"].map((f) => Bun.file(`${import.meta.dir}/../src/contexts/media/${f}`).text()));
    expect(source.map((text) => text.match(/patient\(/g)?.length)).toEqual([2, 2]);
  });
});

describe("rate limit", () => {
  test("a home connection counts once, whichever of its IPv6 addresses it uses", () => {
    const same = [
      ["2001:db8:1:2::1", "2001:db8:1:2:ffff:1:2:3", "2001:DB8:1:2:0:0:0:9"],
      ["203.0.113.7", "::ffff:203.0.113.7"],
    ];
    for (const addresses of same) expect(new Set(addresses.map(clientKey)).size).toBe(1);
    expect(new Set(["2001:db8:1:2::1", "2001:db8:1:3::1", "2001:db8::1", "::1", "203.0.113.7", "203.0.113.8", "unknown"].map(clientKey)).size).toBe(7);
  });
});
