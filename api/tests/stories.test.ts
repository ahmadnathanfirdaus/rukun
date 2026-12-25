import { afterAll, describe, expect, test } from "bun:test";
import type { StoryTray } from "rukun-contract";
import { createTestApi } from "./support.ts";

const api = createTestApi();
afterAll(() => api.stop());

const HOUR = 3_600_000;
const addStory = (author_id: number, ageHours = 0, text = "Cerita") => {
  const created_at = Date.now() - ageHours * HOUR;
  return api.insert("stories", { author_id, text, created_at, expires_at: created_at + 24 * HOUR });
};
const traysOf = async (viewer: number): Promise<StoryTray[]> => (await api.call(viewer, "GET", "/api/stories")).body;

describe("stories", () => {
  test("are only visible to friends and oneself, for a day", async () => {
    const [author, friend, stranger, requested] = [api.addUser(), api.addUser(), api.addUser(), api.addUser()];
    api.befriend(author, friend);
    api.insert("friendships", { user_a: author, user_b: requested, requested_by: requested, created_at: 1 });
    const story = addStory(author, 23);
    const expired = addStory(author, 25);
    for (const viewer of [author, friend]) {
      expect((await traysOf(viewer)).map((t) => [t.author.id, t.stories.map((s) => s.id)])).toEqual([[author, [story]]]);
      expect((await api.call(viewer, "PUT", `/api/stories/${story}/seen`)).status).toBe(200);
      expect((await api.call(viewer, "PUT", `/api/stories/${expired}/seen`)).status).toBe(404);
    }
    for (const viewer of [stranger, requested]) {
      expect(await traysOf(viewer)).toEqual([]);
      expect((await api.call(viewer, "PUT", `/api/stories/${story}/seen`)).status).toBe(404);
      expect((await api.call(viewer, "DELETE", `/api/stories/${story}`)).status).toBe(404);
    }
    expect((await api.call(null, "GET", "/api/stories")).status).toBe(401);
  });

  test("trays start with one's own, then unseen ones, newest first", async () => {
    const viewer = api.addUser();
    const friends = Array.from({ length: 3 }, () => api.addUser());
    for (const friend of friends) api.befriend(viewer, friend);
    addStory(viewer, 20);
    const seen = addStory(friends[0], 1);
    const [older, newer] = [addStory(friends[1], 9), addStory(friends[1], 5)];
    addStory(friends[2], 3);
    await api.call(viewer, "PUT", `/api/stories/${seen}/seen`);
    await api.call(viewer, "PUT", `/api/stories/${seen}/seen`);
    await api.call(viewer, "PUT", `/api/stories/${older}/seen`);
    const trays = await traysOf(viewer);
    expect(trays.map((t) => [t.author.id, t.allSeen])).toEqual([[viewer, false], [friends[2], false], [friends[1], false], [friends[0], true]]);
    expect(trays[2].stories.map((s) => [s.id, s.isSeen])).toEqual([[older, true], [newer, false]]);
  });

  test("are made from text or one's own media", async () => {
    const [author, other] = [api.addUser(), api.addUser()];
    const media = (owner_id: number) => api.insert("media", { owner_id, kind: "image", url: `/m/${owner_id}.jpg`, width: 1, height: 1, created_at: 1 });
    const create = (body: unknown) => api.call(author, "POST", "/api/stories", body);
    expect(await create({ text: "Hello", background: "night" })).toMatchObject({
      status: 201, body: { text: "Hello", background: "night", mediaUrl: null, isSeen: false },
    });
    expect((await create({ mediaId: media(author) })).body).toMatchObject({ mediaUrl: `/m/${author}.jpg`, media: { kind: "image" }, text: null });
    const add = (kind: string) => api.insert("media", { owner_id: author, kind, url: `/m/${kind}`, width: 1, height: 1, created_at: 1, duration_ms: 5000 });
    expect((await create({ mediaId: add("video") })).body).toMatchObject({ mediaUrl: null, media: { kind: "video", url: "/m/video", durationMs: 5000 } });
    for (const kind of ["audio", "file"]) expect((await create({ mediaId: add(kind) })).body.fields).toEqual({ mediaId: "invalid" });
    expect((await create({})).body.fields).toEqual({ text: "required" });
    expect((await create({ text: "a".repeat(501) })).body.fields).toEqual({ text: "too_long" });
    expect((await create({ text: "a", background: "merah" })).body.fields).toEqual({ background: "invalid" });
    expect((await create({ mediaId: media(other) })).body.fields).toEqual({ mediaId: "invalid" });
  });

  test("only the author deletes", async () => {
    const [author, friend] = [api.addUser(), api.addUser()];
    api.befriend(author, friend);
    const story = addStory(author);
    expect((await api.call(friend, "DELETE", `/api/stories/${story}`)).status).toBe(403);
    expect((await api.call(author, "DELETE", `/api/stories/${story}`)).status).toBe(200);
    expect(await traysOf(friend)).toEqual([]);
  });
});
