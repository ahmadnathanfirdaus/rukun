import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { createTestApi, type TestApi } from "./support.ts";

let api: TestApi;
beforeAll(() => { api = createTestApi(); });
afterAll(() => api.stop());

const text = (bytes: Uint8Array | ArrayBuffer): string => Buffer.from(bytes as Uint8Array).toString("base64url");
const sha256 = (data: Uint8Array | string): Uint8Array => new Bun.CryptoHasher("sha256").update(data).digest();
/** The way browsers write a signature: two numbers with their lengths. */
const toDer = (raw: Uint8Array): Uint8Array => {
  const number = (part: Uint8Array) => {
    const digits = [...part.subarray(part.findIndex((byte) => byte !== 0))];
    if (digits[0] & 0x80) digits.unshift(0);
    return [2, digits.length, ...digits];
  };
  const body = [...number(raw.subarray(0, 32)), ...number(raw.subarray(32))];
  return new Uint8Array([0x30, body.length, ...body]);
};

/** A browser with a device that makes passkeys. */
const createBrowser = async () => {
  const keys = (await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"])) as CryptoKeyPair;
  const id = crypto.getRandomValues(new Uint8Array(16));
  const cookies = new Map<string, string>();
  const origin = new URL(api.server.url).origin;
  const send = async (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
    const response = await fetch(new URL(path, origin), {
      method, headers: { Origin: origin, Cookie: [...cookies].map(([name, value]) => `${name}=${value}`).join("; "), ...headers }, ...(body !== undefined && { body: JSON.stringify(body) }),
    });
    for (const cookie of response.headers.getSetCookie()) {
      const [, name, value] = /^([^=]+)=([^;]*)/.exec(cookie)!;
      if (value) cookies.set(name, value);
      else cookies.delete(name);
    }
    return { status: response.status, body: (await response.json()) as any };
  };
  const step = (body: object) => send("POST", "/api/passkeys", body);
  const said = (type: string, challenge: string) => new TextEncoder().encode(JSON.stringify({ type, challenge, origin, crossOrigin: false }));
  const device = (withId: boolean) => new Uint8Array([...sha256("localhost"), 5, 0, 0, 0, 0, ...(withId ? [...new Uint8Array(16), 0, id.length, ...id] : [])]);
  return {
    cookies, send, id: text(id),
    enter: (userId: number) => void cookies.set("rukun_session", api.sessions.start(userId)),
    add: async () => {
      const { status, body } = await step({ step: "add-options" });
      if (status !== 200) return { status, body };
      return step({
        step: "add", id: text(id), clientDataJSON: text(said("webauthn.create", body.challenge)), authenticatorData: text(device(true)),
        publicKey: text(await crypto.subtle.exportKey("spki", keys.publicKey)), algorithm: -7,
      });
    },
    answer: async () => {
      const { body } = await step({ step: "sign-in-options" });
      const [client, data] = [said("webauthn.get", body.challenge), device(false)];
      const signature = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, keys.privateKey, new Uint8Array([...data, ...sha256(client)]));
      return { step: "sign-in", id: text(id), clientDataJSON: text(client), authenticatorData: text(data), signature: text(toDer(new Uint8Array(signature))) };
    },
    step,
  };
};

describe("passkeys", () => {
  test("are added by whoever is signed in, and sign them in later", async () => {
    const userId = api.addUser("Ana Passkey");
    const browser = await createBrowser();
    browser.enter(userId);
    expect((await browser.add()).status).toBe(200);
    expect((await browser.send("GET", "/api/me/passkeys")).body).toEqual([{ id: browser.id, createdAt: expect.any(String), lastUsedAt: null }]);
    await browser.send("DELETE", "/api/session");
    expect((await browser.send("GET", "/api/me")).status).toBe(401);
    const signedIn = await browser.step(await browser.answer());
    expect([signedIn.status, signedIn.body.id]).toEqual([200, userId]);
    expect((await browser.send("GET", "/api/me")).body.id).toBe(userId);
    expect((await browser.send("GET", "/api/me/passkeys")).body[0].lastUsedAt).toEqual(expect.any(String));
  });

  test("need somebody who is signed in to be added", async () => {
    expect((await (await createBrowser()).add()).status).toBe(403);
  });

  test("answer every question once, and only in the browser that was asked", async () => {
    const browser = await createBrowser();
    browser.enter(api.addUser());
    await browser.add();
    await browser.send("DELETE", "/api/session");
    const sent = await browser.answer();
    const other = await createBrowser();
    expect((await other.step(sent)).status).toBe(403);
    expect((await browser.step(sent)).status).toBe(200);
    expect((await browser.step(sent)).status).toBe(403);
  });

  test("do not let the number of a question pass for a session", async () => {
    const browser = await createBrowser();
    await browser.answer();
    browser.cookies.set("rukun_session", browser.cookies.get("rukun_passkey")!);
    expect((await browser.send("GET", "/api/me")).status).toBe(401);
  });

  test("are taken away only by their owner, and are worth nothing then", async () => {
    const [browser, other] = [await createBrowser(), await createBrowser()];
    browser.enter(api.addUser());
    other.enter(api.addUser());
    await browser.add();
    expect((await other.send("DELETE", `/api/me/passkeys/${browser.id}`)).status).toBe(404);
    expect((await browser.send("DELETE", `/api/me/passkeys/${browser.id}`)).status).toBe(200);
    await browser.send("DELETE", "/api/session");
    expect((await browser.step(await browser.answer())).status).toBe(403);
  });

  test("are not for other websites, and not without a limit", async () => {
    const browser = await createBrowser();
    expect((await browser.send("POST", "/api/passkeys", { step: "sign-in-options" }, { Origin: "https://evil.test" })).status).toBe(403);
    const answers = await Promise.all(Array.from({ length: 70 }, () => browser.step({ step: "sign-in-options" })));
    expect(answers.some(({ status }) => status === 429)).toBe(true);
  });
});
