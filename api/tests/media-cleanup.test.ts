import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createMediaServices } from "../src/contexts/media/module.ts";
import { bytes, png } from "./media-samples.ts";
import { createTestApi, type TestApi } from "./support.ts";

const HOUR = 3_600_000;
let api: TestApi;
beforeAll(() => { api = createTestApi(); });
afterAll(() => api.stop());

interface Item { id: number; url: string }
const pathOf = (url: string) => join(api.config.uploadsPath, url.split("/").at(-1)!);
const addPicture = async (user: number): Promise<Item> => {
  const form = new FormData();
  form.set("file", new File([png()], "a.png"));
  return (await api.call(user, "POST", "/api/media", form)).body;
};
/** Registers a file of another kind without uploading it. */
const addFile = (owner_id: number, kind: string, row: Record<string, unknown> = {}): Item => {
  const url = `/media/uploads/${crypto.randomUUID()}.mp4`;
  mkdirSync(api.config.uploadsPath, { recursive: true });
  writeFileSync(pathOf(url), "content");
  return { url, id: api.insert("media", { owner_id, kind, url, width: 1, height: 1, created_at: Date.now(), ...row }) };
};
const isThere = ({ id, url }: Item) => {
  const inDatabase = api.db.query("SELECT 1 FROM media WHERE id = ?").get(id) !== null;
  expect(existsSync(pathOf(url))).toBe(inDatabase);
  return inDatabase;
};
/** Files disappear shortly after the answer. */
const settle = () => Bun.sleep(40);
const sweep = (hoursLater: number) => createMediaServices({ db: api.db, config: api.config, now: () => Date.now() + hoursLater * HOUR }).sweep();
const post = async (user: number, ...items: Item[]): Promise<number> =>
  (await api.call(user, "POST", "/api/posts", { text: "", audience: "public", mediaIds: items.map((i) => i.id) })).body.id;

describe("deleting what showed a file deletes the file", () => {
  test("posts, with the posters of their videos", async () => {
    const me = api.addUser();
    const [picture, poster] = [await addPicture(me), await addPicture(me)];
    const video = addFile(me, "video", { poster_id: poster.id });
    const id = await post(me, picture, video);
    await api.call(api.addUser(), "DELETE", `/api/posts/${id}`);
    await settle();
    expect([picture, poster, video].map(isThere)).toEqual([true, true, true]);
    expect((await api.call(me, "DELETE", `/api/posts/${id}`)).status).toBe(200);
    await settle();
    expect([picture, poster, video].map(isThere)).toEqual([false, false, false]);
    expect((await api.call(me, "GET", picture.url)).status).toBe(404);
    expect(api.db.query("SELECT count(*) AS n FROM loose_files").get()).toEqual({ n: 0 });
  });

  test("listings and stories", async () => {
    const me = api.addUser();
    const [forSale, forStory] = [await addPicture(me), addFile(me, "video")];
    const listing = await api.call(me, "POST", "/api/listings", {
      title: "Table", price: 1, city: "Solo", category: "home", condition: "good", mediaIds: [forSale.id],
    });
    const story = await api.call(me, "POST", "/api/stories", { mediaId: forStory.id });
    await api.call(me, "DELETE", `/api/listings/${listing.body.id}`);
    await api.call(me, "DELETE", `/api/stories/${story.body.id}`);
    await settle();
    expect([forSale, forStory].map(isThere)).toEqual([false, false]);
  });

  test("a replaced profile picture", async () => {
    const me = api.addUser();
    const [first, second] = [await addPicture(me), await addPicture(me)];
    const change = (body: object) => api.call(me, "PATCH", "/api/me/profile", body);
    await change({ avatarUrl: first.url });
    await change({ avatarUrl: first.url, bio: "same" });
    await settle();
    expect(isThere(first)).toBe(true);
    await change({ coverUrl: first.url });
    await change({ avatarUrl: second.url });
    await settle();
    expect(isThere(first)).toBe(true); // still the cover
    await change({ coverUrl: "/media/generated/cover/1.svg" });
    await settle();
    expect([first, second].map(isThere)).toEqual([false, true]);
  });
});

describe("a file stays as long as anything shows it", () => {
  test("by id or by address", async () => {
    const [me, other] = [api.addUser(), api.addUser()];
    const chat = (await api.call(me, "POST", "/api/conversations", { userId: other })).body.id;
    const places: ((item: Item) => unknown)[] = [
      (i) => api.call(me, "PATCH", "/api/me/profile", { avatarUrl: i.url }),
      (i) => api.call(me, "PATCH", "/api/me/profile", { coverUrl: i.url }),
      (i) => api.call(me, "POST", `/api/conversations/${chat}/messages`, { text: "", mediaId: i.id }),
      (i) => api.insert("messages", { conversation_id: chat, sender_id: me, text: "", media_url: i.url, created_at: 1 }),
      (i) => api.call(me, "POST", "/api/stories", { mediaId: i.id }),
      (i) => api.insert("stories", { author_id: me, media_url: i.url, created_at: 1, expires_at: 2 }),
      (i) => api.insert("groups", { slug: i.url, name: "g", category: "c", cover_url: i.url, created_at: 1 }),
      (i) => api.insert("events", { host_id: me, title: "e", place: "p", cover_url: i.url, starts_at: 1, ends_at: 2 }),
      (i) => addFile(me, "video", { poster_id: i.id, created_at: Date.now() + 100 * HOUR }),
      (i) => api.db.query("INSERT INTO listing_media VALUES (?, 0, ?)").run(
        api.insert("listings", { seller_id: me, title: "t", price: 1, city: "c", category: "home", condition: "good", created_at: 1 }), i.id),
    ];
    const pictures: Item[] = [];
    for (const use of places) {
      const picture = await addPicture(me);
      const id = await post(me, picture);
      await use(picture);
      await api.call(me, "DELETE", `/api/posts/${id}`);
      pictures.push(picture);
    }
    await settle();
    await sweep(48);
    expect(pictures.map(isThere)).toEqual(places.map(() => true));
  });

  test("nobody can use, or hold on to, the file of someone else", async () => {
    const [me, other] = [api.addUser(), api.addUser()];
    const picture = await addPicture(me);
    const video = addFile(other, "video");
    for (const url of [picture.url, video.url, `/media/uploads/${crypto.randomUUID()}.png`]) {
      for (const field of ["avatarUrl", "coverUrl"]) {
        expect((await api.call(other, "PATCH", "/api/me/profile", { [field]: url })).body.fields).toEqual({ [field]: "invalid" });
      }
    }
  });
});

describe("the regular clean-up", () => {
  test("removes uploads nobody used within a day", async () => {
    const me = api.addUser();
    const [unused, used] = [await addPicture(me), await addPicture(me)];
    await post(me, used);
    const generated = api.insert("media", { owner_id: me, kind: "image", url: "/media/generated/photo/1.svg", width: 1, height: 1, created_at: 1 });
    await sweep(23);
    expect([unused, used].map(isThere)).toEqual([true, true]);
    await sweep(25);
    expect([unused, used].map(isThere)).toEqual([false, true]);
    expect(api.db.query("SELECT 1 FROM media WHERE id = ?").get(generated)).not.toBeNull();
  });

  test("removes what a crash left behind, and nothing it does not know", async () => {
    const [left, foreign] = [1, 2].map(() => `${crypto.randomUUID()}.png`);
    for (const name of [left, foreign]) writeFileSync(join(api.config.uploadsPath, name), bytes("x"));
    api.insert("loose_files", { name: left, since: Date.now() });
    api.insert("loose_files", { name: "../../important.png", since: 1 });
    await sweep(0.5);
    expect(existsSync(join(api.config.uploadsPath, left))).toBe(true);
    await sweep(2);
    expect(existsSync(join(api.config.uploadsPath, left))).toBe(false);
    expect(existsSync(join(api.config.uploadsPath, foreign))).toBe(true);
  });
});
