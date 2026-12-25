import { afterAll, describe, expect, test } from "bun:test";
import { describePhoto, PHOTO_SCENES } from "../src/contexts/media/generated/photos/scenes.ts";
import { describeListing, PRODUCT_KINDS } from "../src/contexts/media/generated/listing.ts";
import { avatarUrl, drawPicture, listingPicture, photoPicture, PICTURE_KINDS, type PictureKind } from "../src/contexts/media/generated/pictures.ts";
import { generatedMediaRoutes } from "../src/contexts/media/generated/routes.ts";
import { toBunRoutes } from "../src/shared/http/endpoint.ts";

const server = Bun.serve({ port: 0, routes: toBunRoutes([generatedMediaRoutes], () => null) as Bun.Serve.Routes<undefined, string>, fetch: () => new Response(null, { status: 404 }) });
afterAll(() => server.stop(true));
const get = (path: string) => fetch(new URL(path, server.url));

const SIZES: Record<PictureKind, (seed: number) => [number, number]> = {
  avatar: () => [400, 400], cover: () => [1200, 450], group: () => [1200, 450], event: () => [1200, 450], listing: () => [900, 900],
  photo: (seed) => (seed % 2 ? [900, 1200] : [1200, 900]),
};
const MAX_BYTES = 12.6 * 1024;

describe("generated pictures", () => {
  test("are served to anyone, with headers for a file that never changes", async () => {
    for (const kind of PICTURE_KINDS) {
      const response = await get(`/media/generated/${kind}/7.svg`);
      expect(response.status).toBe(200);
      expect(response.headers.get("Content-Type")).toStartWith("image/svg+xml");
      expect(response.headers.get("Cache-Control")).toContain("immutable");
      expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
      expect(await response.text()).toBe(drawPicture(kind, 7));
    }
  });

  test("answer 404 for unknown kinds and malformed seeds", async () => {
    for (const path of ["logo/1.svg", "toString/1.svg", "photo/-1.svg", "photo/1.5.svg", "photo/1e3.svg", "photo/01.svg", "photo/abc.svg", "photo/1.png", "photo/1", "photo/12345678901.svg", "photo/%2e%2e%2f1.svg"]) {
      expect((await get(`/media/generated/${path}`)).status, path).toBe(404);
    }
  });

  test("are small, self-contained drawings of the promised size", () => {
    for (const kind of PICTURE_KINDS) {
      for (let seed = 0; seed < 300; seed++) {
        const svg = drawPicture(kind, seed);
        const [w, h] = SIZES[kind](seed);
        const label = `${kind} ${seed}`;
        expect(svg, label).toStartWith(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"`);
        expect(svg.length, label).toBeLessThan(MAX_BYTES);
        expect(svg, label).not.toMatch(/NaN|undefined|Infinity|<script|<image|<foreignObject|\son\w+=|href="(?!#)|url\((?!#)|[\u0000-\u0008]/);
        const ids = new Set([...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
        for (const [, id] of svg.matchAll(/(?:url\(|href=")#([^)"]+)/g)) expect(ids.has(id), `${label} #${id}`).toBeTrue();
      }
    }
  });

  test("differ by seed and stay the same for one seed", () => {
    for (const kind of PICTURE_KINDS) {
      expect(drawPicture(kind, 4)).toBe(drawPicture(kind, 4));
      expect(new Set(Array.from({ length: 100 }, (_, seed) => drawPicture(kind, seed))).size).toBeGreaterThan(80);
    }
  });

  test("can be chosen by subject", () => {
    for (const scene of PHOTO_SCENES) {
      for (const portrait of [false, true]) {
        const picture = photoPicture(scene, 12, portrait);
        const seed = Number(/(\d+)\.svg$/.exec(picture.url)![1]);
        expect(describePhoto(seed)).toEqual({ scene, width: picture.width, height: picture.height, alt: picture.alt });
        expect([picture.width, picture.height]).toEqual(portrait ? [900, 1200] : [1200, 900]);
        expect(picture.alt.length).toBeGreaterThan(10);
      }
    }
    for (const kind of PRODUCT_KINDS) {
      const picture = listingPicture(kind, 3);
      const seed = Number(/(\d+)\.svg$/.exec(picture.url)![1]);
      expect(describeListing(seed)).toEqual({ kind, category: picture.category, colorName: picture.colorName, alt: picture.alt });
    }
    expect(avatarUrl("veiled", 2)).toBe("/media/generated/avatar/8.svg");
  });
});
