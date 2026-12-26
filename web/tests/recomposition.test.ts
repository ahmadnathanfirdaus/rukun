import { flushSync, remember } from "compose-typescript";
import { countRuns } from "compose-typescript/testing";
import { beforeAll, expect, it, vi } from "vitest";
import { FeedList } from "../src/presentation/posts/feed/feed-list.ts";
import { FeedViewModel } from "../src/presentation/posts/feed/feed-view-model.ts";
import { PostOverlays } from "../src/presentation/posts/store/post-overlays.ts";
import { byName, click, fakeServices, loadParts, page, photo, renderPosts } from "./posts-support.ts";
import { post, settle } from "./support.ts";

beforeAll(loadParts);

/** Upper limit for one reaction in a feed of ten posts. Lower it when the framework skips more; never raise it. */
const LIMIT = 18;

it("a reaction only reruns a small part of the feed", async () => {
  vi.stubGlobal("IntersectionObserver", class { observe() {} disconnect() {} });
  const services = fakeServices({ posts: { react: vi.fn(async () => ({ total: 1, top: ["like" as const], mine: "like" as const })) } });
  const vm = new FeedViewModel(services.store, async () => page(Array.from({ length: 10 }, (_, i) => post(i + 1))));
  await settle();
  const screen = renderPosts(() => FeedList(vm, remember(() => new PostOverlays(services)), "Nothing"));
  await settle(); // The pictures of the people cannot be loaded here, and give way to initials.
  const runs = await countRuns(async () => {
    click(screen.container, "Suka");
    await settle();
  });
  expect(runs.total).toBeGreaterThan(0);
  expect(runs.total, JSON.stringify(runs.byName)).toBeLessThanOrEqual(LIMIT);
  screen.dispose();
  vi.unstubAllGlobals();
});

it("opening a photo leaves all other posts alone", async () => {
  vi.stubGlobal("IntersectionObserver", class { observe() {} disconnect() {} });
  const services = fakeServices();
  const vm = new FeedViewModel(services.store, async () => page(Array.from({ length: 10 }, (_, i) => post(i + 1, { media: [photo(100 + i)] }))));
  await settle();
  const screen = renderPosts(() => FeedList(vm, remember(() => new PostOverlays(services)), "Nothing"));
  const tile = byName(screen.container, "Buka foto 1 dari 1");
  tile.dispatchEvent(new Event("pointerenter"));
  await settle();
  const { byName: counts } = await countRuns(() => {
    tile.click();
    flushSync();
  });
  const runs = new Map(counts);
  expect([runs.get("ImageViewer"), runs.get("Photo"), runs.get("PostCard"), runs.get("FeedList")]).toEqual([1, 1, undefined, undefined]);
  screen.dispose();
  vi.unstubAllGlobals();
});
