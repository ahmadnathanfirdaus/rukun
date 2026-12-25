import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { SESSION_COOKIE } from "../src/contexts/accounts/sessions.ts";
import { parseRange } from "../src/contexts/media/ranges.ts";
import { createTestApi, type TestApi } from "./support.ts";

const LETTERS = "abcdefghijklmnopqrstuvwxyz";
let api: TestApi;
let user: number;
beforeAll(() => {
  api = createTestApi();
  user = api.addUser();
  mkdirSync(api.config.uploadsPath, { recursive: true });
});
afterAll(() => api.stop());

const addFile = (type: string, fileName: string | null = null, content = LETTERS): string => {
  const name = `${crypto.randomUUID()}.${type}`;
  writeFileSync(join(api.config.uploadsPath, name), content);
  api.insert("media", { owner_id: user, kind: "file", url: `/media/uploads/${name}`, width: 0, height: 0, created_at: 1, file_name: fileName });
  return `/media/uploads/${name}`;
};
const get = async (path: string, headers: Record<string, string> = {}, method = "GET") => {
  const response = await fetch(new URL(path, api.server.url), { method, headers: { Cookie: `${SESSION_COOKIE}=${api.sessions.start(user)}`, ...headers } });
  return { status: response.status, headers: response.headers, text: await response.text() };
};

test("reads the Range header", () => {
  const cases: [string | null, ReturnType<typeof parseRange>][] = [
    ["bytes=0-0", { start: 0, end: 0 }], ["bytes=5-", { start: 5, end: 9 }], ["bytes=-3", { start: 7, end: 9 }], ["bytes=2-500", { start: 2, end: 9 }],
    ["bytes=-500", { start: 0, end: 9 }], ["Bytes = 1-2", null], ["bytes= 1 - 2 ", { start: 1, end: 2 }],
    ["bytes=10-", "outside"], ["bytes=99999999999999999999-", "outside"], ["bytes=-0", "outside"],
    [null, null], ["", null], ["bytes=", null], ["bytes=-", null], ["bytes=5-2", null], ["bytes=0-1,4-5", null], ["items=0-1", null], ["bytes=a-b", null], ["bytes=1.5-2", null],
  ];
  for (const [header, expected] of cases) expect([header, parseRange(header, 10)]).toEqual([header, expected]);
});

describe("parts of a file", () => {
  test("whole, first bytes, the middle and the end", async () => {
    const path = addFile("mp4");
    const whole = await get(path);
    expect([whole.status, whole.text, whole.headers.get("Accept-Ranges"), whole.headers.get("Content-Length")]).toEqual([200, LETTERS, "bytes", "26"]);
    for (const [range, text, answer] of [["0-1", "ab", "0-1"], ["10-12", "klm", "10-12"], ["24-", "yz", "24-25"], ["-3", "xyz", "23-25"], ["20-900", "uvwxyz", "20-25"]]) {
      const part = await get(path, { Range: `bytes=${range}` });
      expect([part.status, part.text, part.headers.get("Content-Range"), part.headers.get("Content-Length")]).toEqual([206, text, `bytes ${answer}/26`, String(text.length)]);
      expect(part.headers.get("Content-Type")).toBe("video/mp4");
      expect(part.headers.get("X-Content-Type-Options")).toBe("nosniff");
      expect(part.headers.get("Cache-Control")).toContain("immutable");
    }
    expect((await get(path, { Range: "bytes=0-1,3-4" })).status).toBe(200);
  });

  test("outside of the file", async () => {
    const answer = await get(addFile("mp4"), { Range: "bytes=26-" });
    expect([answer.status, answer.headers.get("Content-Range")]).toEqual([416, "bytes */26"]);
    expect(answer.headers.get("Cache-Control")).toBeNull();
  });

  test("only of the same file as before", async () => {
    const path = addFile("mp4");
    const { headers } = await get(path);
    const [etag, date] = [headers.get("ETag")!, headers.get("Last-Modified")!];
    expect(etag).toMatch(/^"[^"]+"$/);
    for (const [known, status] of [[etag, 206], [date, 206], ['"other"', 200], [`W/${etag}`, 200], ["Thu, 01 Jan 1970 00:00:00 GMT", 200]] as const) {
      expect([known, (await get(path, { "Range": "bytes=0-1", "If-Range": known })).status]).toEqual([known, status]);
    }
    for (const known of [etag, `W/${etag}`, `"x", ${etag}`, "*"]) expect(await get(path, { "If-None-Match": known })).toMatchObject({ status: 304, text: "" });
    expect((await get(path, { "If-None-Match": '"x"' })).status).toBe(200);
    expect((await get(path, { "If-Modified-Since": date })).status).toBe(304);
    expect((await get(path, { "If-Modified-Since": date, "If-None-Match": '"x"' })).status).toBe(200);
  });

  test("HEAD tells the size without sending anything", async () => {
    const path = addFile("mp4");
    const head = await get(path, { Range: "bytes=0-1" }, "HEAD");
    expect([head.status, head.text, head.headers.get("Content-Length"), head.headers.get("Accept-Ranges")]).toEqual([200, "", "26", "bytes"]);
    expect((await get(path.replace(/[0-9a-f]{8}/, "00000000"), {}, "HEAD")).status).toBe(404);
  });
});

describe("documents", () => {
  test("are always saved under a safe name", async () => {
    const { headers } = await get(addFile("pdf", "Tagihan \"Mei\" é 😀.pdf"));
    expect(headers.get("Content-Type")).toBe("application/pdf");
    expect(headers.get("Content-Disposition")).toBe(`attachment; filename="Tagihan _Mei_ _ __.pdf"; filename*=UTF-8''Tagihan%20_Mei_%20%C3%A9%20%F0%9F%98%80.pdf`);
    expect(headers.get("Content-Security-Policy")).toContain("sandbox");
  });

  test("never run, whatever they are called", async () => {
    const page = await get(addFile("txt", "x\r\nContent-Type: text/html\r\n\r\n.html", "<script>alert(1)</script>"));
    expect(page.headers.get("Content-Type")).toBe("text/plain; charset=utf-8");
    expect(page.headers.get("Content-Disposition")).toBe(`attachment; filename="xContent-Type_ text_html.html.txt"; filename*=UTF-8''xContent-Type_%20text_html.html.txt`);
    expect(page.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(page.headers.get("Content-Security-Policy")).toStartWith("default-src 'none'");
    for (const type of ["html", "svg", "js", "constructor", "exe"]) expect((await get(addFile(type))).status).toBe(404);
  });
});
