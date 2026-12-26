import { flushSync, remember } from "compose-typescript";
import type { MediaItem } from "rukun-contract";
import { beforeAll, expect, it, vi } from "vitest";
import { FeedList } from "../src/presentation/posts/feed/feed-list.ts";
import { FeedViewModel } from "../src/presentation/posts/feed/feed-view-model.ts";
import { PostOverlays } from "../src/presentation/posts/store/post-overlays.ts";
import { byName, click, fakeServices, loadParts, page, photo, renderPosts } from "./posts-support.ts";
import { post, settle } from "./support.ts";

beforeAll(loadParts);

const showFeed = async (posts: ReturnType<typeof post>[], services = fakeServices()) => {
  const vm = new FeedViewModel(services.store, async () => page(posts));
  await settle();
  return { services, screen: renderPosts(() => FeedList(vm, remember(() => new PostOverlays(services)), "Nothing")) };
};

it("a post that cannot be shown leaves the others alone, and can be tried again", async () => {
  // Something the server should never send.
  const media = [null] as unknown as MediaItem[];
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const { screen } = await showFeed([post(1), post(2, { media }), post(3)]);
  expect([screen.container.textContent!.includes("Post 1"), screen.container.textContent!.includes("Post 3")]).toEqual([true, true]);
  expect(screen.container.textContent).toContain("This post cannot be shown.");
  media[0] = photo(9);
  [...screen.container.querySelectorAll("button")].find((b) => b.textContent === "Try again")!.click();
  await settle();
  expect(screen.container.textContent).toContain("Post 2");
  screen.dispose();
  log.mockRestore();
});

it("a post in a group can be reported by members, and not by those who decide about it", async () => {
  const group = { slug: "bikes", name: "Evening Rides" };
  const report = vi.fn(async () => undefined);
  const services = fakeServices({ posts: { report } });
  const { screen } = await showFeed([post(1, { group }), post(2, { group, canDelete: true })], services);
  const items = () => [...screen.container.querySelectorAll<HTMLElement>("[role=menuitem]")];
  const open = (index: number) => { [...screen.container.querySelectorAll<HTMLElement>("button[aria-label^='Menu for the post']")][index]!.click(); flushSync(); };
  open(1);
  expect(items().map((i) => i.textContent)).not.toContain("Report to the group admins");
  open(1);
  open(0);
  items().find((i) => i.textContent === "Report to the group admins")!.click();
  await settle();
  const form = screen.container.querySelector("form[aria-label='Report this post']")!;
  form.dispatchEvent(new Event("submit", { cancelable: true }));
  await settle();
  expect([report.mock.calls.length, form.textContent!.includes("Choose a reason.")]).toEqual([0, true]);
  form.querySelector<HTMLInputElement>("input[value=unkind]")!.click();
  flushSync();
  form.dispatchEvent(new Event("submit", { cancelable: true }));
  await settle();
  expect(report).toHaveBeenCalledWith(1, { reason: "unkind", note: "" });
  screen.dispose();
});

it("a post is saved from its card", async () => {
  const setSaved = vi.fn(async () => true);
  const { screen } = await showFeed([post(1)], fakeServices({ posts: { setSaved } }));
  click(screen.container, "Save the post by Person 2");
  await settle();
  expect([setSaved.mock.lastCall, byName(screen.container, "Save the post by Person 2").getAttribute("aria-pressed")]).toEqual([[1, true], "true"]);
  screen.dispose();
});
