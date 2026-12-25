import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { readConfig } from "../src/config.ts";
import { createMediaServices } from "../src/contexts/media/module.ts";
import { SESSION_COOKIE } from "../src/contexts/accounts/sessions.ts";
import { bytes, mp4, ogg, pdf, PLACE, png, wav, webm } from "./media-samples.ts";
import { createTestApi, type TestApi } from "./support.ts";

const KB = 1024;
const limits = {
  ...readConfig({}).uploads, chunkBytes: 64 * KB, openSessions: 4, openBytes: 3000 * KB, storageBytes: 5000 * KB,
  maxBytes: { image: 300 * KB, video: 2000 * KB, audio: 400 * KB, file: 400 * KB },
};
let api: TestApi;
beforeAll(() => { api = createTestApi({ uploads: limits }); });
afterAll(() => api.stop());

type Input = Partial<{ fileName: unknown; mimeType: unknown; sizeBytes: unknown; purpose: unknown }>;
const start = (user: number, input: Input = {}) =>
  api.call(user, "POST", "/api/uploads", { fileName: "video.mp4", mimeType: "video/mp4", sizeBytes: 1000, purpose: "message", ...input });
/** Sends raw bytes. */
const put = async (user: number, id: string, offset: number | string | null, body: ConstructorParameters<typeof Response>[0], headers: Record<string, string> = {}) => {
  const url = new URL(`/api/uploads/${id}${offset === null ? "" : `?offset=${offset}`}`, api.server.url);
  // An answer before the body has ended confuses the connection pool of Bun's fetch, so every request gets its own connection.
  const response = await fetch(url, { method: "PUT", body, keepalive: false, headers: { Cookie: `${SESSION_COOKIE}=${api.sessions.start(user)}`, ...headers } });
  return { status: response.status, body: (await response.json()) as any };
};
const complete = (user: number, id: string, body: object = {}) => api.call(user, "POST", `/api/uploads/${id}/complete`, body);
const partial = (id: string) => join(api.config.uploadsPath, "partial", id);
/** The whole way in one go. */
const upload = async (user: number, content: Uint8Array<ArrayBuffer>, input: Input = {}, completion: object = {}) => {
  const session = await start(user, { sizeBytes: content.length, ...input });
  expect(session.status).toBe(201);
  for (let offset = 0; offset < content.length; offset += limits.chunkBytes) {
    expect((await put(user, session.body.id, offset, content.slice(offset, offset + limits.chunkBytes))).status).toBe(200);
  }
  return { id: session.body.id as string, ...(await complete(user, session.body.id, completion)) };
};

describe("sending a file in parts", () => {
  test("puts it together again and serves it", async () => {
    const me = api.addUser();
    const content = mp4({ mdat: bytes("x".repeat(150 * KB)) });
    const session = await start(me, { sizeBytes: content.length });
    expect(session.status).toBe(201);
    expect(session.body).toEqual({ id: expect.stringMatching(/^[0-9a-f-]{36}$/), chunkBytes: 64 * KB, receivedBytes: 0, expiresAt: expect.any(String) });
    const { id } = session.body;
    // Parts may be smaller than allowed.
    expect((await put(me, id, 0, content.slice(0, 1000))).body.receivedBytes).toBe(1000);
    expect((await put(me, id, 1000, content.slice(1000, 60 * KB))).body.receivedBytes).toBe(60 * KB);
    expect((await api.call(me, "GET", `/api/uploads/${id}`)).body).toEqual({ ...session.body, receivedBytes: 60 * KB });
    expect((await complete(me, id)).status).toBe(409);
    for (let offset = 60 * KB; offset < content.length; offset += 64 * KB) await put(me, id, offset, content.slice(offset, offset + 64 * KB));

    const done = await complete(me, id, { alt: " Ombak ", durationMs: 2900.4, width: 640, height: 480 });
    expect(done.status).toBe(201);
    expect(done.body).toEqual({
      id: expect.any(Number), kind: "video", url: expect.stringMatching(/^\/media\/uploads\/[0-9a-f-]{36}\.mp4$/), width: 640, height: 480, alt: "Ombak",
      durationMs: 3000, sizeBytes: content.length, mimeType: "video/mp4",
    });
    expect(existsSync(partial(id))).toBe(false);
    const stored = readFileSync(join(api.config.uploadsPath, done.body.url.split("/").at(-1)));
    expect(stored.length).toBe(content.length);
    expect(stored.includes(PLACE)).toBe(false);
    expect(stored.includes("x".repeat(150 * KB))).toBe(true);
  });

  test("a wrong position is answered with the right one", async () => {
    const me = api.addUser();
    const { id } = (await start(me)).body;
    await put(me, id, 0, "a".repeat(100));
    for (const offset of [0, 99, 101, 5000]) {
      const answer = await put(me, id, offset, "b");
      expect([answer.status, answer.body.receivedBytes, answer.body.id]).toEqual([409, 100, id]);
    }
    expect((await put(me, id, null, "b")).body.fields).toEqual({ offset: "required" });
    for (const offset of ["-1", "1e2", "abc", "100.0"]) expect((await put(me, id, offset, "b")).body.fields).toEqual({ offset: "invalid" });
    expect(readFileSync(partial(id), "latin1")).toBe("a".repeat(100));
  });

  test("never stores more than was announced", async () => {
    const me = api.addUser();
    const { id } = (await start(me, { sizeBytes: 100 })).body;
    await put(me, id, 0, "a".repeat(60));
    expect((await put(me, id, 60, "b".repeat(41))).body.fields).toEqual({ body: "too_long" });
    // Without a Content-Length the size only shows while reading.
    const endless = () => new ReadableStream({
      async pull(controller) {
        controller.enqueue(new Uint8Array(16 * KB).fill(99));
        await Bun.sleep(1);
      },
    });
    expect((await put(me, id, 60, endless())).body.fields).toEqual({ body: "too_long" });
    expect((await api.call(me, "GET", `/api/uploads/${id}`)).body.receivedBytes).toBe(60);
    expect(readFileSync(partial(id)).length).toBeLessThanOrEqual(100);
    expect((await put(me, id, 60, null)).body.fields).toEqual({ body: "required" });
    expect((await put(me, id, 60, "c".repeat(40))).body.receivedBytes).toBe(100);
    expect(readFileSync(partial(id), "latin1")).toBe("a".repeat(60) + "c".repeat(40));
    expect((await put(me, id, 100, "d")).body.fields).toEqual({ body: "too_long" });

    const large = (await start(me, { sizeBytes: 200 * KB })).body;
    expect((await put(me, large.id, 0, "a".repeat(64 * KB + 1))).body.fields).toEqual({ body: "too_long" });
  });

  test("two requests for the same part do not mix", async () => {
    const me = api.addUser();
    const { id } = (await start(me, { sizeBytes: 60 * KB })).body;
    const slow = (letter: number) => new ReadableStream({
      async start(controller) {
        for (let i = 0; i < 10; i++) {
          controller.enqueue(new Uint8Array(6 * KB).fill(letter));
          await Bun.sleep(3);
        }
        controller.close();
      },
    });
    const answers = await Promise.all([97, 98, 99].map((letter) => put(me, id, 0, slow(letter))));
    expect(answers.map((a) => a.status).sort()).toEqual([200, 409, 409]);
    expect(answers.filter((a) => a.status === 409).every((a) => a.body.id === id)).toBe(true);
    const text = readFileSync(partial(id), "latin1");
    expect([text.length, new Set(text).size]).toEqual([60 * KB, 1]);
  });

  test("keeps what arrived before the connection broke", async () => {
    const me = api.addUser();
    const content = pdf("a".repeat(5000));
    const { id } = (await start(me, { sizeBytes: content.length, mimeType: "application/pdf", fileName: "a.pdf" })).body;
    const socket = await Bun.connect({ hostname: "127.0.0.1", port: api.server.port!, socket: { data() {} } });
    socket.write(`PUT /api/uploads/${id}?offset=0 HTTP/1.1\r\nHost: x\r\nCookie: ${SESSION_COOKIE}=${api.sessions.start(me)}\r\nContent-Length: ${content.length}\r\n\r\n`);
    socket.write(content.slice(0, 1200));
    await Bun.sleep(50);
    expect((await put(me, id, 0, "x")).status).toBe(409); // still being written
    socket.end();
    let received = 0;
    for (let i = 0; i < 200 && !received; i++) {
      await Bun.sleep(5);
      received = (await api.call(me, "GET", `/api/uploads/${id}`)).body.receivedBytes;
    }
    expect(received).toBe(1200);
    expect((await put(me, id, received, content.slice(received))).status).toBe(200);
    expect((await complete(me, id)).body).toMatchObject({ kind: "file", fileName: "a.pdf", sizeBytes: content.length });
  });
});

describe("completing", () => {
  test("can be repeated when the answer got lost", async () => {
    const me = api.addUser();
    const { id, body } = await upload(me, webm());
    expect(body.kind).toBe("video");
    for (let i = 0; i < 2; i++) expect(await complete(me, id)).toMatchObject({ status: 201, body });
    const session = await api.call(me, "GET", `/api/uploads/${id}`);
    expect([session.status, session.body.receivedBytes]).toEqual([200, webm().length]);
    expect((await put(me, id, webm().length, "x")).status).toBe(409);
    expect((await complete(api.addUser(), id)).status).toBe(404);
    expect(api.db.query("SELECT count(*) AS n FROM media WHERE owner_id = ?").get(me)).toEqual({ n: 1 });

    // Until the session would have ended, also when the file was not used yet.
    let time = Date.now() + 23.9 * 3_600_000;
    const later = createMediaServices({ db: api.db, config: api.config, now: () => time });
    await later.sweep();
    expect(await later.uploads.complete(me, id, {})).toEqual(body);
    time += 3_600_000;
    expect(later.uploads.complete(me, id, {})).rejects.toThrow();
  });

  test("twice at the same time makes one file", async () => {
    const me = api.addUser();
    const content = webm();
    const { id } = (await start(me, { sizeBytes: content.length, mimeType: "video/webm" })).body;
    await put(me, id, 0, content);
    const answers = await Promise.all([1, 2, 3].map(() => complete(me, id)));
    expect(answers.map((a) => a.status)).toEqual([201, 201, 201]);
    expect(new Set(answers.map((a) => a.body.id)).size).toBe(1);
  });

  test("checks that the content is what it claims to be", async () => {
    const me = api.addUser();
    const html = bytes("<html><script>alert(document.cookie)</script></html>");
    for (const [content, input] of [
      [html, { mimeType: "image/png", fileName: "a.png" }], [html, { mimeType: "video/mp4" }], [html, { mimeType: "text/plain", fileName: "a.txt" }],
      [html, { mimeType: "" }], [pdf(), { mimeType: "image/png" }], [png(), { mimeType: "video/mp4" }], [bytes("plain text"), { mimeType: "application/pdf" }],
      [pdf(), { purpose: "post", mimeType: "" }], [ogg(), { purpose: "story", mimeType: "video/ogg" }], [bytes("MZ\x90\0\x01\x02"), { mimeType: "" }],
    ] as [Uint8Array<ArrayBuffer>, Input][]) {
      const answer = await upload(me, content, input);
      expect([answer.status, answer.body.fields]).toEqual([422, { file: "invalid" }]);
      // Sending it again would not help, so nothing is kept.
      expect(existsSync(partial(answer.id))).toBe(false);
      expect((await complete(me, answer.id)).status).toBe(404);
    }
  });

  test("pictures are cleaned and measured by the server", async () => {
    const me = api.addUser();
    const secret = bytes(png().slice(0, 33), [0, 0, 0, 7], "tEXtrahasia", [0, 0, 0, 0], png().slice(33));
    const { body } = await upload(me, secret, { mimeType: "image/png", purpose: "avatar" }, { width: 5, height: 5 });
    expect(body).toMatchObject({ kind: "image", width: 1920, height: 1080, sizeBytes: png().length });
    expect((await api.call(me, "GET", body.url)).body).not.toContain("rahasia");
  });

  test("takes measurements only when they make sense", async () => {
    const me = api.addUser();
    const content = webm();
    const { id } = (await start(me, { sizeBytes: content.length })).body;
    await put(me, id, 0, content);
    for (const [field, value] of [["durationMs", -1], ["durationMs", 9e9], ["width", "640"], ["height", 1e6], ["width", null, "ok"], ["alt", "a".repeat(301)]] as const) {
      const answer = await complete(me, id, { [field]: value, ...(value === null && { height: -5 }) });
      expect(Object.keys(answer.body.fields)).toEqual([value === null ? "height" : field]);
    }
    // A mistake in the details does not cost the upload.
    expect((await complete(me, id, { width: 640 })).body).toMatchObject({ width: 320, height: 240 });
  });

  test("a recording keeps its waveform, also inside a message", async () => {
    const [me, friend] = [api.addUser(), api.addUser()];
    const levels = Array.from({ length: 64 }, (_, i) => i / 63);
    const { body, status } = await upload(me, wav(), { mimeType: "audio/wav", fileName: "voice.wav" }, { waveform: levels });
    expect([status, body.kind, body.durationMs]).toEqual([201, "audio", 1000]);
    expect(body.waveform).toEqual(levels.map((level) => Math.round(level * 100) / 100));
    expect(api.db.query("SELECT length(waveform) AS size FROM media WHERE id = ?").get(body.id)).toEqual({ size: 64 });

    const chat = (await api.call(me, "POST", "/api/conversations", { userId: friend })).body.id;
    await api.call(me, "POST", `/api/conversations/${chat}/messages`, { text: "", mediaId: body.id });
    const seen = await api.call(friend, "GET", `/api/conversations/${chat}/messages`);
    expect(seen.body.items[0]).toMatchObject({ mediaUrl: null, media: { kind: "audio", waveform: body.waveform } });
  });

  test("a waveform has to be up to 64 numbers from 0 to 1, and only belongs to audio", async () => {
    const me = api.addUser();
    const content = wav();
    const { id } = (await start(me, { sizeBytes: content.length, mimeType: "audio/wav", fileName: "voice.wav" })).body;
    await put(me, id, 0, content);
    const refused = [[[0.5, 1.01], "invalid"], [[-0.1], "invalid"], [["1"], "invalid"], [[null], "invalid"], ["loud", "invalid"], [Array(65).fill(0.5), "too_long"]] as const;
    for (const [waveform, code] of refused) expect((await complete(me, id, { waveform })).body.fields).toEqual({ waveform: code });
    expect((await complete(me, id, { waveform: [] })).body).not.toHaveProperty("waveform");
    expect((await upload(me, mp4(), {}, { waveform: [0.5] })).body).not.toHaveProperty("waveform");
  });

  test("a poster has to be one's own picture", async () => {
    const [me, other] = [api.addUser(), api.addUser()];
    const poster = (await upload(me, png(), { mimeType: "image/png" })).body;
    const theirs = (await upload(other, png(), { mimeType: "image/png" })).body;
    const video = (await upload(me, webm(), {}, { posterMediaId: poster.id })).body;
    expect(video.posterUrl).toBe(poster.url);
    for (const posterMediaId of [theirs.id, video.id, 999_999]) {
      expect((await upload(me, webm(), {}, { posterMediaId })).body.fields).toEqual({ posterMediaId: "invalid" });
    }
  });
});

describe("limits", () => {
  test("types and sizes depend on the purpose", async () => {
    const me = api.addUser();
    const fields = async (input: Input) => (await start(me, input)).body.fields;
    for (const purpose of ["avatar", "cover", "listing"]) expect(await fields({ purpose })).toEqual({ mimeType: "invalid" });
    for (const purpose of ["post", "story"]) {
      expect(await fields({ purpose, mimeType: "audio/mpeg" })).toEqual({ mimeType: "invalid" });
      expect(await fields({ purpose, mimeType: "application/pdf" })).toEqual({ mimeType: "invalid" });
    }
    for (const mimeType of ["text/html", "image/svg+xml", "application/xhtml+xml", "text/xml", "application/javascript", "TEXT/JavaScript; charset=utf-8"]) {
      expect(await fields({ mimeType })).toEqual({ mimeType: "invalid" });
    }
    expect(await fields({ mimeType: "image/png", sizeBytes: 300 * KB + 1 })).toEqual({ sizeBytes: "too_long" });
    expect(await fields({ sizeBytes: 2000 * KB + 1 })).toEqual({ sizeBytes: "too_long" });
    expect(await fields({ sizeBytes: 0 })).toEqual({ sizeBytes: "invalid" });
    for (const sizeBytes of [-5, 1.5, "100", 1e300]) expect(await fields({ sizeBytes })).toEqual({ sizeBytes: "invalid" });
    expect(await fields({ purpose: "virus", fileName: "", sizeBytes: null })).toEqual({ purpose: "invalid", fileName: "required", sizeBytes: "required" });
    expect(await fields({ purpose: "__proto__" })).toEqual({ purpose: "invalid" });
  });

  test("an unknown type cannot get around the limit of what it turns out to be", async () => {
    const me = api.addUser();
    const { body } = await upload(me, bytes("a".repeat(500 * KB)), { mimeType: "", fileName: "a.bin" });
    expect(body.fields).toEqual({ file: "too_long" });
  });

  test("only so many unfinished uploads at once", async () => {
    const me = api.addUser();
    const sessions = [];
    for (let i = 0; i < 4; i++) sessions.push((await start(me)).body.id);
    const refused = await start(me);
    expect(refused.status).toBe(429);
    expect(Number(refused.headers.get("Retry-After"))).toBeGreaterThan(80_000);
    expect((await start(api.addUser())).status).toBe(201);
    expect((await api.call(me, "DELETE", `/api/uploads/${sessions[0]}`)).status).toBe(200);
    expect((await start(me)).status).toBe(201);

    const other = api.addUser();
    expect((await start(other, { sizeBytes: 1800 * KB })).status).toBe(201);
    expect((await start(other, { sizeBytes: 1300 * KB })).status).toBe(429);
    expect((await start(other, { sizeBytes: 1100 * KB })).status).toBe(201);
  });

  test("and only so much storage", async () => {
    const me = api.addUser();
    api.insert("media", { owner_id: me, kind: "video", url: "/media/uploads/x.mp4", width: 1, height: 1, created_at: Date.now(), size_bytes: 4500 * KB });
    expect(await start(me, { sizeBytes: 600 * KB })).toMatchObject({ status: 413, body: { error: "storage_full" } });
    expect((await start(me, { sizeBytes: 400 * KB })).status).toBe(201);
    expect((await start(me, { sizeBytes: 200 * KB })).status).toBe(413);
    api.db.query("UPDATE media SET size_bytes = ? WHERE owner_id = ?").run(5000 * KB, me);
    const form = new FormData();
    form.set("file", new File([png()], "a.png"));
    expect((await api.call(me, "POST", "/api/media", form)).status).toBe(413);
  });
});

describe("sessions", () => {
  test("belong to one person", async () => {
    const [me, other] = [api.addUser(), api.addUser()];
    const { id } = (await start(me)).body;
    expect((await api.call(other, "GET", `/api/uploads/${id}`)).status).toBe(404);
    expect((await put(other, id, 0, "x")).status).toBe(404);
    expect((await complete(other, id)).status).toBe(404);
    expect((await api.call(other, "DELETE", `/api/uploads/${id}`)).status).toBe(404);
    expect((await api.call(null, "GET", `/api/uploads/${id}`)).status).toBe(401);
    expect((await api.call(me, "GET", `/api/uploads/${id}`)).body.receivedBytes).toBe(0);
    for (const unknown of [crypto.randomUUID(), "..%2F..%2Fetc", "%00", "1"]) {
      expect((await api.call(me, "GET", `/api/uploads/${unknown}`)).status).toBe(404);
      expect((await put(me, unknown, 0, "x")).status).toBe(404);
    }
  });

  test("another site cannot write to them", async () => {
    const me = api.addUser();
    const { id } = (await start(me)).body;
    expect((await put(me, id, 0, "x", { Origin: "https://jahat.test" })).status).toBe(403);
  });

  test("cancelling deletes what arrived, also in the middle of a part", async () => {
    const me = api.addUser();
    const { id } = (await start(me, { sizeBytes: 60 * KB })).body;
    let release = () => {};
    const waiting = new Promise<void>((done) => { release = done; });
    const writing = put(me, id, 0, new ReadableStream({
      async start(controller) {
        controller.enqueue(new Uint8Array(1000));
        await waiting;
        controller.enqueue(new Uint8Array(1000));
        controller.close();
      },
    }));
    await Bun.sleep(30);
    expect((await api.call(me, "DELETE", `/api/uploads/${id}`)).status).toBe(200);
    release();
    expect((await writing).status).toBe(404);
    expect(existsSync(partial(id))).toBe(false);
    expect((await api.call(me, "GET", `/api/uploads/${id}`)).status).toBe(404);
  });

  test("end after a day, and their files go with them", async () => {
    const me = api.addUser();
    const { id, expiresAt } = (await start(me)).body;
    await put(me, id, 0, "abc");
    let time = Date.parse(expiresAt) - 1;
    const later = createMediaServices({ db: api.db, config: api.config, now: () => time });
    await later.sweep();
    expect(later.uploads.find(me, id).receivedBytes).toBe(3);
    time += 1;
    expect(() => later.uploads.find(me, id)).toThrow();
    expect(existsSync(partial(id))).toBe(true);
    await later.sweep();
    expect(readdirSync(join(api.config.uploadsPath, "partial"))).not.toContain(id);
    expect((await api.call(me, "GET", `/api/uploads/${id}`)).status).toBe(404);
  });
});
