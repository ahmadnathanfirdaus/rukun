import { afterAll, describe, expect, test } from "bun:test";
import { readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { readImageInfo } from "../src/contexts/media/image-info.ts";
import { stripMetadata } from "../src/contexts/media/strip-metadata.ts";
import { png as wholePng } from "./media-samples.ts";
import { createTestApi } from "./support.ts";

const api = createTestApi();
const user = api.addUser();
afterAll(() => {
  api.stop();
  rmSync(api.config.uploadsPath, { recursive: true, force: true });
});

const bytes = (...parts: (string | number[])[]) =>
  new Uint8Array(parts.flatMap((p) => (typeof p === "string" ? [...p].map((c) => c.charCodeAt(0)) : p)));
const png = bytes([0x89], "PNG\r\n", [0x1a, 0x0a, 0, 0, 0, 13], "IHDR", [0, 0, 0x07, 0x80, 0, 0, 0x04, 0x38, 8, 6, 0, 0, 0]);
const gif = bytes("GIF89a", [0x40, 0x01, 0xc8, 0x00, 0, 0, 0]);
const webp = (chunk: string, data: number[]) => bytes("RIFF", [0, 0, 0, 0], "WEBP", chunk, [data.length, 0, 0, 0], data);
const frame = [0xff, 0xc0, 0, 11, 8, 0x01, 0x2c, 0x01, 0x90, 1, 1, 0x11, 0];
const jpeg = bytes([0xff, 0xd8, 0xff, 0xe0, 0, 4, 1, 1, 0xff, 0xff, 0xc4, 0, 3, 0], [0xff, 0xc2, ...frame.slice(2)]);
/** 400 by 300 pixels, with an EXIF note that it should be turned. */
const turnedJpeg = (orientation: number) => bytes(
  [0xff, 0xd8, 0xff, 0xe1, 0, 34], "Exif\0\0", "MM", [0, 42, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, orientation, 0, 0, 0, 0, 0, 0], frame,
);

const upload = (content: Uint8Array<ArrayBuffer> | string, { name = "photo.png", type = "image/png", alt }: { name?: string; type?: string; alt?: string } = {}) => {
  const form = new FormData();
  form.set("file", new File([content], name, { type }));
  if (alt !== undefined) form.set("alt", alt);
  return api.call(user, "POST", "/api/media", form);
};

describe("reading images", () => {
  test("finds type and size in every format", () => {
    expect(readImageInfo(png)).toEqual({ type: "png", width: 1920, height: 1080 });
    expect(readImageInfo(gif)).toEqual({ type: "gif", width: 320, height: 200 });
    expect(readImageInfo(jpeg)).toEqual({ type: "jpeg", width: 400, height: 300 });
    expect(readImageInfo(webp("VP8 ", [0, 0, 0, 0x9d, 0x01, 0x2a, 0x20, 0x03, 0x58, 0x02]))).toEqual({ type: "webp", width: 800, height: 600 });
    expect(readImageInfo(webp("VP8L", [0x2f, 0x1f, 0xc3, 0x95, 0x00]))).toEqual({ type: "webp", width: 800, height: 600 });
    expect(readImageInfo(webp("VP8X", [0, 0, 0, 0, 0x1f, 0x03, 0, 0x57, 0x02, 0]))).toEqual({ type: "webp", width: 800, height: 600 });
  });
  test("follows the rotation stored by phones", () => {
    expect(readImageInfo(turnedJpeg(1))).toMatchObject({ width: 400, height: 300 });
    expect(readImageInfo(turnedJpeg(6))).toMatchObject({ width: 300, height: 400 });
  });
  test("refuses anything cut off or unknown", () => {
    for (const whole of [png, gif, jpeg, turnedJpeg(6)]) {
      expect(readImageInfo(whole.slice(0, 8))).toBeNull();
    }
    for (const other of [bytes(""), bytes("<svg xmlns='http://www.w3.org/2000/svg'/>"), bytes("%PDF-1.7 abcdefgh"), webp("XXXX", [0, 0])]) {
      expect(readImageInfo(other)).toBeNull();
    }
    expect(readImageInfo(bytes(gif.slice(0, 6).reduce((s, b) => s + String.fromCharCode(b), ""), [0, 0, 0, 0]))).toBeNull();
  });
});

describe("removing metadata", () => {
  const has = (content: Uint8Array, secret: string) => Buffer.from(content).includes(secret);
  const chunk = (name: string, data: string) => bytes([0, 0, 0, data.length], name, data, [1, 2, 3, 4]);

  test("drops JPEG metadata, comments and trailing pictures, but keeps pixels, colors and rotation", () => {
    const segment = (marker: number, data: string) => bytes([0xff, marker, 0, data.length + 2], data);
    const scan = bytes([0xff, 0xda, 0, 3, 0, 0x11, 0xff, 0, 0x22, 0xff, 0xd0, 0x33]);
    const turned = turnedJpeg(6);
    const photo = Buffer.concat([
      turned.slice(0, 38), segment(0xe1, "http://ns.adobe.com/xap GPSprivate"), segment(0xed, "IPTCprivate"), segment(0xfe, "private"),
      segment(0xe2, "ICC_PROFILE color"), segment(0xe2, "MPF secrets"), turned.slice(38), scan, bytes([0xff, 0xd9]), turned, bytes("secrets"),
    ]);
    const clean = stripMetadata(photo, "jpeg");
    expect(has(clean, "private")).toBe(false);
    expect(has(clean, "ICC_PROFILE color")).toBe(true);
    expect(Buffer.from(clean).includes(scan)).toBe(true);
    expect(readImageInfo(clean)).toEqual({ type: "jpeg", width: 300, height: 400 });
    expect([...clean.slice(-2)]).toEqual([0xff, 0xd9]);
    expect(stripMetadata(clean, "jpeg")).toEqual(clean);
  });

  test("drops PNG and WebP metadata", () => {
    const picture = Buffer.concat([png, bytes([9, 9, 9, 9]), chunk("tEXt", "private"), chunk("eXIf", "private"), chunk("IDAT", "pixels"), chunk("IEND", ""), bytes("secrets")]);
    const cleanPng = stripMetadata(picture, "png");
    expect([has(cleanPng, "private"), has(cleanPng, "pixels")]).toEqual([false, true]);

    const extended = Buffer.concat([webp("VP8X", [0x0c, 0, 0, 0, 0x1f, 0x03, 0, 0x57, 0x02, 0]), bytes("VP8 ", [4, 0, 0, 0], "img!", "EXIF", [7, 0, 0, 0], "private", [0])]);
    const cleanWebp = Buffer.from(stripMetadata(extended, "webp"));
    expect([has(cleanWebp, "private"), has(cleanWebp, "img!"), cleanWebp[20]]).toEqual([false, true, 0]);
    expect(cleanWebp.readUInt32LE(4)).toBe(cleanWebp.length - 8);
  });
});

describe("uploads", () => {
  test("stores the file under a random name and serves it safely", async () => {
    const { status, body } = await upload(png, { name: "../../evil.html", type: "text/html", alt: " Beach " });
    expect(status).toBe(201);
    expect(body).toEqual({ id: expect.any(Number), kind: "image", url: expect.stringMatching(/^\/media\/uploads\/[0-9a-f-]{36}\.png$/), width: 1920, height: 1080, alt: "Beach", mimeType: "image/png", sizeBytes: png.length });
    expect(readdirSync(api.config.uploadsPath)).toEqual([body.url.split("/").at(-1)]);

    const served = await api.call(user, "GET", body.url);
    expect(served.status).toBe(200);
    expect(served.headers.get("Content-Type")).toBe("image/png");
    expect(served.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(served.headers.get("Cache-Control")).toBe("private, max-age=31536000, immutable");
    expect(served.headers.get("Content-Disposition")).toBe("inline");
    expect(served.headers.get("Content-Security-Policy")).toContain("default-src 'none'");
    expect(served.headers.get("Content-Security-Policy")).toContain("sandbox");
    for (const method of ["GET", "HEAD"]) expect((await api.call(null, method, body.url)).status).toBe(401);

    const post = await api.call(user, "POST", "/api/posts", { text: "", audience: "public", mediaIds: [body.id] });
    expect(post.body.media).toEqual([body]);
  });

  test("decides the type by content", async () => {
    expect((await upload(gif, { name: "photo.png" })).body.url).toEndWith(".gif");
    const svg = "<svg xmlns='http://www.w3.org/2000/svg'><script>alert(1)</script></svg>";
    for (const type of ["image/svg+xml", "image/png"]) expect((await upload(svg, { type })).body.fields).toEqual({ file: "invalid" });
  });

  test("refuses missing, large and malformed input", async () => {
    expect((await api.call(user, "POST", "/api/media", new FormData())).body.fields).toEqual({ file: "required" });
    expect((await upload("")).body.fields).toEqual({ file: "required" });
    expect((await upload(png, { alt: "a".repeat(301) })).body.fields).toEqual({ alt: "too_long" });
    expect((await api.call(user, "POST", "/api/media", { file: "x" })).body.fields).toEqual({ file: "invalid" });
    const large = new Uint8Array(10 * 1024 * 1024 + 1);
    large.set(png);
    expect((await upload(large)).body.fields).toEqual({ file: "too_long" });
    // With the body, so that a refusal says what was wrong.
    expect(await upload(large.slice(0, -1))).toMatchObject({ status: 201, body: { kind: "image" } });
    expect((await api.call(null, "POST", "/api/media", new FormData())).status).toBe(401);
  });

  test("refuses pictures that would unpack into gigabytes", async () => {
    expect((await upload(wholePng(60_000, 60_000))).body.fields).toEqual({ file: "invalid" });
    expect((await upload(wholePng(19_000, 19_000))).body.fields).toEqual({ file: "invalid" });
    expect((await upload(wholePng(12_000, 9_000))).status).toBe(201);
  });

  test("never leaves the uploads folder", async () => {
    writeFileSync(join(api.config.uploadsPath, "private.txt"), "private");
    for (const name of ["private.txt", "..%2F..%2Fetc%2Fpasswd", "%2e%2e%2fpackage.json", "..%5Cpackage.json", `${crypto.randomUUID()}.png`, `${crypto.randomUUID()}.png%00.svg`]) {
      expect((await api.call(user, "GET", `/media/uploads/${name}`)).status).toBe(404);
    }
  });
});

test("pictures sent at the same moment share one limit on storage", async () => {
  const size = wholePng().length;
  const small = createTestApi({ uploads: { ...api.config.uploads, storageBytes: size * 3 } });
  const owner = small.addUser();
  const statuses = await Promise.all(Array.from({ length: 12 }, async () => {
    const form = new FormData();
    form.set("file", new File([wholePng()], "a.png", { type: "image/png" }));
    return (await small.call(owner, "POST", "/api/media", form)).status;
  }));
  const stored = small.db.query<{ total: number }, []>("SELECT coalesce(sum(size_bytes), 0) AS total FROM media").get()!.total;
  small.stop();
  expect(stored).toBeLessThanOrEqual(size * 3);
  expect(statuses).toContain(201);
  expect(statuses).toContain(413);
});
