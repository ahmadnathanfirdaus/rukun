import { afterAll, describe, expect, test } from "bun:test";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { png } from "./media-samples.ts";
import { createTestApi } from "./support.ts";

const api = createTestApi();
mkdirSync(api.config.uploadsPath, { recursive: true });
afterAll(() => {
  api.stop();
  rmSync(api.config.uploadsPath, { recursive: true, force: true });
});

const addFile = (owner_id: number, row: Record<string, unknown> = {}): { id: number; url: string } => {
  const name = `${crypto.randomUUID()}.png`;
  writeFileSync(join(api.config.uploadsPath, name), png());
  const url = `/media/uploads/${name}`;
  return { id: api.insert("media", { owner_id, kind: "image", url, width: 1, height: 1, alt: "", created_at: Date.now(), size_bytes: 1, mime_type: "image/png", ...row }), url };
};
const open = async (viewer: number | null, url: string): Promise<number> => (await api.call(viewer, "GET", url)).status;
const [owner, friend, stranger] = [api.addUser(), api.addUser(), api.addUser()];
api.befriend(owner, friend);
const statuses = async (url: string) => [await open(owner, url), await open(friend, url), await open(stranger, url), await open(null, url)];

describe("an uploaded file", () => {
  test("is the owner's alone until something shows it", async () => {
    expect(await statuses(addFile(owner).url)).toEqual([200, 404, 404, 401]);
  });

  test("follows the post, also when its audience changes later", async () => {
    const file = addFile(owner);
    const post = api.addPost(owner, { audience: "friends" });
    api.insert("post_media", { post_id: post, media_id: file.id, position: 0 });
    expect(await statuses(file.url)).toEqual([200, 200, 404, 401]);
    api.db.query("UPDATE posts SET audience = 'only_me' WHERE id = ?").run(post);
    expect(await statuses(file.url)).toEqual([200, 404, 404, 401]);
    api.db.query("UPDATE posts SET audience = 'public' WHERE id = ?").run(post);
    expect(await statuses(file.url)).toEqual([200, 200, 200, 401]);
  });

  test("of a message is for the people in the conversation", async () => {
    const file = addFile(owner);
    const { id: conversation_id } = (await api.call(owner, "POST", "/api/conversations", { userId: friend })).body;
    api.insert("messages", { conversation_id, sender_id: owner, media_id: file.id, media_url: file.url, created_at: Date.now() });
    expect(await statuses(file.url)).toEqual([200, 200, 404, 401]);
  });

  test("of a story is for friends, for as long as the story lasts", async () => {
    const file = addFile(owner);
    const story = api.insert("stories", { author_id: owner, media_id: file.id, media_url: file.url, created_at: Date.now(), expires_at: Date.now() + 60_000 });
    expect(await statuses(file.url)).toEqual([200, 200, 404, 401]);
    api.db.query("UPDATE stories SET expires_at = ? WHERE id = ?").run(Date.now() - 1, story);
    expect(await statuses(file.url)).toEqual([200, 404, 404, 401]);
  });

  test("that is the poster of a video is seen by whoever sees the video", async () => {
    const poster = addFile(owner);
    const video = addFile(owner, { poster_id: poster.id });
    const post = api.addPost(owner, { audience: "friends" });
    api.insert("post_media", { post_id: post, media_id: video.id, position: 0 });
    expect(await statuses(poster.url)).toEqual([200, 200, 404, 401]);
  });

  test("used as a profile picture is for everyone who is signed in", async () => {
    const file = addFile(owner);
    api.db.query("UPDATE users SET avatar_url = ? WHERE id = ?").run(file.url, owner);
    expect(await statuses(file.url)).toEqual([200, 200, 200, 401]);
  });

  test("is found without reading a whole table for messages, posts, and stories", () => {
    const plan = api.db.query<{ detail: string }, []>(`
      EXPLAIN QUERY PLAN SELECT 1 FROM media item WHERE item.url = 'x' AND (
        EXISTS (SELECT 1 FROM messages x WHERE x.media_id = item.id) OR EXISTS (SELECT 1 FROM messages x WHERE x.media_url = item.url)
        OR EXISTS (SELECT 1 FROM post_media x WHERE x.media_id = item.id) OR EXISTS (SELECT 1 FROM stories x WHERE x.media_url = item.url))
    `).all().map((r) => r.detail);
    expect(plan.filter((line) => line.startsWith("SCAN") && !line.includes("CONSTANT"))).toEqual([]);
  });
});

describe("limits for writing", () => {
  test("messages and friend requests", async () => {
    const [a, b] = [api.addUser(), api.addUser()];
    const { id } = (await api.call(a, "POST", "/api/conversations", { userId: b })).body;
    const sent = await Promise.all(Array.from({ length: 62 }, () => api.call(a, "POST", `/api/conversations/${id}/messages`, { text: "again" })));
    expect(sent.filter((r) => r.status === 429)).toHaveLength(2);
    const asked: number[] = [];
    for (let i = 0; i < 61; i++) {
      asked.push((await api.call(a, "PUT", `/api/friends/${b}`)).status);
      await api.call(a, "DELETE", `/api/friends/${b}`);
    }
    expect([asked.filter((s) => s === 200).length, asked.at(-1)]).toEqual([60, 429]);
  });
});
