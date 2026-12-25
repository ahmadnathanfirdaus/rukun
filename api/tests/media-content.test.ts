import { afterAll, describe, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { open } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createFileSource } from "../src/contexts/media/content/file-source.ts";
import { fitsAnnounced } from "../src/contexts/media/content/file-types.ts";
import { inspectContent } from "../src/contexts/media/content/inspect.ts";
import { safeFileName } from "../src/contexts/media/file-names.ts";
import { aac, box, bytes, element, mp3, mp4, ogg, pdf, PLACE, png, samplesAt, wav, webm, zip } from "./media-samples.ts";

const folder = mkdtempSync(join(tmpdir(), "rukun-content-"));
afterAll(() => rmSync(folder, { recursive: true, force: true }));

/** Returns what was found and the file as it is afterwards. */
const inspect = async (content: Uint8Array) => {
  const path = join(folder, crypto.randomUUID());
  writeFileSync(path, content);
  const handle = await open(path, "r+");
  try {
    return { found: await inspectContent(createFileSource(handle, content.length)), after: readFileSync(path) };
  } finally {
    await handle.close();
  }
};
const typeOf = async (content: Uint8Array) => (await inspect(content)).found?.type ?? null;

describe("recognizing files", () => {
  test("by content", async () => {
    const samples: [string, Uint8Array][] = [
      ["png", png()], ["mp4", mp4()], ["mov", mp4({ brand: "qt  " })], ["m4a", mp4({ tracks: [{ handler: "soun" }] })],
      ["webm", webm()], ["webm", webm({ isLive: true })], ["weba", webm({ tracks: [2] })], ["mkv", webm({ docType: "matroska" })],
      ["ogg", ogg()], ["mp3", mp3()], ["wav", wav()], ["aac", aac()], ["pdf", pdf()], ["zip", zip("a.txt")],
      ["docx", zip("[Content_Types].xml", "word/document.xml")], ["xlsx", zip("[Content_Types].xml", "xl/workbook.xml")],
      ["pptx", zip("[Content_Types].xml", "ppt/presentation.xml")], ["txt", bytes("name,price\r\nteh,5000\n")],
      ["txt", new Uint8Array(Buffer.from("\ufeffShopping list: coffee ☕"))], ["txt", bytes("The free tea is <b>here</b>")],
    ];
    for (const [type, content] of samples) expect([type, await typeOf(content)]).toEqual([type, type]);
  });

  test("office files with macros count as plain archives", async () => {
    expect(await typeOf(zip("[Content_Types].xml", "word/document.xml", "word/vbaProject.bin"))).toBe("zip");
  });

  test("refuses pages, drawings, scripts, programs and video formats nobody plays", async () => {
    for (const content of [
      "<!DOCTYPE html><p>hello", "  \n\t<HTML>", "<script>alert(1)</script>", "<svg xmlns='http://www.w3.org/2000/svg'/>", "<?xml version='1.0'?><a/>",
      "<!-- x --><script>", "<?php echo 1;", "#!/bin/sh\nrm -rf /", "MZ\x90\0\x03\0\0\0", "\x7fELF\x02\x01\x01\0", "\xcf\xfa\xed\xfe\x07\0\0\x01", "caf\xe9", "a\0b",
    ]) expect(await typeOf(bytes(content))).toBeNull();
    expect(await typeOf(new Uint8Array(Buffer.from("\ufeff <html>")))).toBeNull();
    expect(await typeOf(bytes(" ".repeat(300_000), "<html>"))).toBeNull();
    expect(await typeOf(ogg("\x80theora"))).toBeNull();
    expect(await typeOf(mp4({ tracks: [{ handler: "pict" }] }))).toBeNull();
  });

  test("refuses files that are cut off", async () => {
    for (const whole of [mp4(), webm(), pdf(), zip("a.txt")]) expect(await typeOf(whole.slice(0, -3))).toBeNull();
    // Sound without an index plays up to where it ends, so only the containers with one are strict.
    for (const whole of [mp4(), webm(), zip("a.txt")]) {
      for (let length = 1; length < Math.min(whole.length, 400); length += 7) expect(["txt", null]).toContain(await typeOf(whole.slice(0, length)));
    }
  });

  test("survives random damage", async () => {
    let seed = 7;
    const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    for (const whole of [mp4({ tracks: [{}, { handler: "meta", tables: samplesAt(24, 4) }] }), webm(), webm({ isLive: true }), wav(), ogg(), zip("[Content_Types].xml", "word/document.xml")]) {
      for (let round = 0; round < 150; round++) {
        const broken = whole.slice();
        for (let i = 0; i < 4; i++) broken[random(broken.length)] = random(256);
        const { after } = await inspect(broken);
        expect(after.length).toBe(broken.length);
      }
    }
  });
});

describe("dimensions and duration", () => {
  test("come from the container", async () => {
    expect((await inspect(mp4())).found).toEqual({ type: "mp4", durationMs: 3000, width: 320, height: 240 });
    expect((await inspect(mp4({ tracks: [{ isSideways: true }] }))).found).toMatchObject({ width: 240, height: 320 });
    expect((await inspect(webm())).found).toEqual({ type: "webm", durationMs: 3000, width: 320, height: 240 });
    expect((await inspect(wav())).found).toEqual({ type: "wav", durationMs: 1000 });
  });
});

describe("removing the place", () => {
  test("from MP4, without moving anything", async () => {
    const before = mp4();
    const { after } = await inspect(before);
    expect(Buffer.from(before).includes(PLACE)).toBe(true);
    expect(after.includes(PLACE)).toBe(false);
    expect(after.includes("camera")).toBe(false);
    expect(after.includes(Buffer.alloc(8, 0x5a))).toBe(false); // moment of recording
    expect(after.length).toBe(before.length);
    expect(after.indexOf("pixels and sound")).toBe(Buffer.from(before).indexOf("pixels and sound"));
    expect((await inspect(after)).found).toMatchObject({ type: "mp4", durationMs: 3000, width: 320 });
  });

  test("also from the data track of action cameras, together with its samples", async () => {
    const gps = { handler: "meta", tables: samplesAt(24 + 6, 4, 2) };
    const { found, after } = await inspect(mp4({ tracks: [{}, gps], mdat: "pixelsGPS1GPS2sound" }));
    expect(found?.type).toBe("mp4");
    expect(after.includes("GPS")).toBe(false);
    expect(after.toString("latin1", 24, 43)).toBe(`pixels${"\0".repeat(8)}sound`);
    expect(after.includes("meta")).toBe(false);
  });

  test("refuses data tracks that point outside of the media data, or hide in fragments", async () => {
    const gps = (offset: number, size: number) => ({ handler: "meta", tables: samplesAt(offset, size) });
    for (const track of [gps(0, 4), gps(20, 8), gps(24, 5000), gps(0xfffffff0, 4), { handler: "camm", tables: [box("stsz", [0])] }]) {
      expect(await typeOf(mp4({ tracks: [{}, track] }))).toBeNull();
    }
    expect(await typeOf(mp4({ tracks: [{}, gps(24, 4)], extra: [box("mvex")] }))).toBeNull();
    expect(await typeOf(mp4({ extra: [box("mvex")] }))).toBe("mp4");
  });

  test("from WebM", async () => {
    for (const options of [{}, { isLive: true }, { after: [element([0x19, 0x41, 0xa4, 0x69], PLACE)] }]) {
      const before = webm(options);
      const { after } = await inspect(before);
      expect(after.includes(PLACE)).toBe(false);
      expect(after.length).toBe(before.length);
      expect(after.includes("pixels and sound")).toBe(true);
      expect((await inspect(after)).found).toMatchObject({ type: "webm", width: 320 });
    }
  });
});

test("content has to fit the announced type", () => {
  for (const [announced, found] of [
    ["", "pdf"], ["application/octet-stream", "mp4"], ["image/png", "jpg"], ["video/webm", "weba"], ["video/mp4", "m4a"], ["application/vnd.ms-excel", "txt"],
    ["application/zip", "docx"], ["application/x-zip-compressed", "zip"], ["text/csv", "txt"],
  ] as const) expect([announced, found, fitsAnnounced(announced, found)]).toEqual([announced, found, true]);
  for (const [announced, found] of [["image/png", "mp4"], ["application/pdf", "zip"], ["video/mp4", "txt"], ["text/plain", "zip"], ["application/zip", "pdf"]] as const) {
    expect([announced, found, fitsAnnounced(announced, found)]).toEqual([announced, found, false]);
  }
});

test("names of downloads are safe and honest", () => {
  expect(safeFileName("Laporan Akhir.PDF", "pdf")).toBe("Laporan Akhir.pdf");
  expect(safeFileName("tagihan.pdf.exe", "txt")).toBe("tagihan.pdf.exe.txt");
  expect(safeFileName("page.html", "txt")).toBe("page.html.txt");
  expect(safeFileName("foto\u202egpj.exe", "zip")).toBe("fotogpj.exe.zip");
  expect(safeFileName("../../etc/passwd", "txt")).toBe("_.._etc_passwd.txt");
  expect(safeFileName("a\r\nSet-Cookie: x=1.txt", "txt")).toBe("aSet-Cookie_ x=1.txt");
  expect(safeFileName("CON.txt", "txt")).toBe("_CON.txt");
  for (const empty of [null, "", "...", "\u0000"]) expect(safeFileName(empty, "pdf")).toBe("file.pdf");
  expect(safeFileName(`${"é".repeat(300)}.csv`, "txt")).toBe(`${"é".repeat(120)}.csv`);
});
