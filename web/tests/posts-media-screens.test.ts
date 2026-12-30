import { flushSync, remember } from "compose-typescript";
import type { TestScreen } from "compose-typescript/testing";
import { createFakePlayback, restoreBrowser, type FakePlayback } from "compose-typescript/video/testing";
import type { MediaItem, Post } from "rukun-contract";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { FeedList } from "../src/presentation/posts/feed/feed-list.ts";
import { FeedViewModel, type FeedOptions } from "../src/presentation/posts/feed/feed-view-model.ts";
import { PostOverlays, type PostServices } from "../src/presentation/posts/store/post-overlays.ts";
import { StoriesViewModel } from "../src/presentation/posts/stories/stories-view-model.ts";
import { StorySection } from "../src/presentation/posts/stories/story-section.ts";
import { byName, click, comment, fakeServices, file, loadParts, page, photo, press, renderPosts, story, tray, type } from "./posts-support.ts";
import { post, settle } from "./support.ts";

// Test browsers cannot open pictures. The checks before that are tested on their own.
vi.mock("../src/presentation/posts/media/prepare-media.ts", async (original) => ({
  ...(await original<object>()), prepareOnDevice: { photo: async (sent: File) => sent },
}));

beforeAll(loadParts);

let screen: TestScreen;
let playback: FakePlayback;
/** Scrolls a video into view, for the part that starts it. */
let bringIntoView = (_video: Element) => {};
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  const watched = new Map<Element, (entries: object[]) => void>();
  vi.stubGlobal("IntersectionObserver", class {
    constructor(private readonly callback: (entries: object[]) => void) {}
    observe(el: Element) { watched.set(el, this.callback); }
    disconnect() {}
  });
  bringIntoView = (video) => {
    const box = { width: 400, height: 300 };
    watched.get(video)!([{ isIntersecting: true, boundingClientRect: box, intersectionRect: box, rootBounds: { width: 400, height: 800 } }]);
  };
  playback = createFakePlayback();
});
afterEach(() => {
  screen.dispose();
  restoreBrowser();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const showFeed = async (services: PostServices, items: Post[], options: FeedOptions = {}) => {
  const vm = new FeedViewModel(services.store, async () => page(items), options);
  await settle();
  screen = renderPosts(() => FeedList(vm, remember(() => new PostOverlays(services)), "Nothing"));
  return screen.container;
};
const video = (id: number, more: Partial<MediaItem> = {}) =>
  photo(id, { kind: "video", url: `/m/${id}.mp4`, posterUrl: `/m/${id}.jpg`, durationMs: 65_000, ...more });
const openDialog = (container: HTMLElement) => [...container.querySelectorAll<HTMLElement>("dialog[open]")].at(-1)!;

it("a video in the feed starts without sound in view, and gets sound with a click", async () => {
  const container = await showFeed(fakeServices(), [post(1, { media: [video(5)] }), post(2, { media: [video(6)] })]);
  // Only a picture and a button, until it is on the screen.
  expect([container.querySelectorAll("video").length, container.querySelector("img[src='/m/5.jpg']") !== null]).toEqual([0, true]);
  for (const play of container.querySelectorAll("[aria-label='Play: Video by Person 2']")) bringIntoView(play.parentElement!);
  await settle();
  const [first, second] = container.querySelectorAll("video");
  expect([first.getAttribute("poster"), first.getAttribute("preload"), playback.playing.length]).toEqual(["/m/5.jpg", "none", 0]);
  bringIntoView(first);
  bringIntoView(second);
  await settle();
  expect([playback.playing.length, first.muted, second.muted]).toEqual([2, true, true]);
  const [forFirst, forSecond] = [...container.querySelectorAll<HTMLElement>("[aria-label='Turn on sound']")].filter((b) => b.textContent);
  forFirst.click();
  await settle();
  expect([first.muted, second.muted]).toEqual([false, true]);
  forSecond.click();
  await settle();
  // Only one has sound: the other one stopped.
  expect([first.paused, second.paused, second.muted]).toEqual([true, false, false]);
});

it("a video starts with sound when it is clicked, also for people who want nothing to move by itself", async () => {
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  const container = await showFeed(fakeServices(), [post(1, { media: [video(5)] })]);
  const play = byName(container, "Play: Video by Person 2");
  bringIntoView(play.parentElement!);
  await settle();
  expect(container.querySelector("video")).toBeNull();
  play.click();
  await settle();
  const player = container.querySelector("video")!;
  expect([player.paused, player.muted, document.activeElement!.contains(player)]).toEqual([false, false, true]);
});

it("a video between photos shows its length, and plays in the viewer", async () => {
  const react = vi.fn(async () => ({ total: 1, top: ["like" as const], mine: "like" as const }));
  const services = fakeServices({ posts: { react } });
  const container = await showFeed(services, [post(1, { media: [photo(4), video(5)], commentCount: 3 })]);
  expect(byName(container, "Open video 2 of 2").textContent).toContain("1:05");
  click(container, "Open photo 1 of 2");
  const dialog = openDialog(container);
  await settle();
  expect(dialog.querySelector("video")!.paused).toBe(true);
  press(dialog.querySelector("[data-k-viewer-stage]")!, "ArrowRight");
  await settle();
  expect(dialog.querySelector("video")!.paused).toBe(false);
  click(dialog, "Like");
  await settle();
  expect(react).toHaveBeenCalledWith(1, "like");
  expect(dialog.querySelector("[aria-label='Your reaction: Like']")).not.toBeNull();
  click(dialog, "3 comments");
  expect([container.querySelector("dialog[open]"), location.pathname]).toEqual([null, "/posts/1"]);
});

const pasteInto = (target: EventTarget, files: File[]) => {
  const event = new Event("paste", { bubbles: true, cancelable: true });
  Object.defineProperty(event, "clipboardData", { value: { files, types: ["Files"] } });
  target.dispatchEvent(event);
  flushSync();
};

it("takes a pasted screenshot, refuses other files with a reason, and sends what is there", async () => {
  const create = vi.fn(async () => post(9, { isMine: true }));
  const container = await showFeed(fakeServices({ posts: { create }, upload: async () => photo(31) }), [post(1)], { composer: {} });
  click(container, "What are you thinking about, Person?");
  const dialog = openDialog(container);
  pasteInto(dialog, [new File(["x"], "notes.pdf", { type: "application/pdf" }), file("shot.png")]);
  expect(dialog.querySelector("[role=alert]")!.textContent).toContain("notes.pdf is not a photo or video");
  await settle();
  expect(dialog.textContent).toContain("Uploaded");
  await vi.waitFor(() => expect(dialog.textContent).toContain("Photo quality"));
  click(dialog, "Post");
  await settle();
  expect(create).toHaveBeenCalledWith(expect.objectContaining({ mediaIds: [31] }));
  expect(container.querySelector("dialog[open]")).toBeNull();
});

it("explains a failed upload, which can be retried or taken out", async () => {
  const upload = vi.fn().mockRejectedValue(Object.assign(new Error("full"), { status: 413 }));
  const container = await showFeed(fakeServices({ upload }), [post(1)], { composer: {} });
  click(container, "What are you thinking about, Person?");
  const dialog = openDialog(container);
  pasteInto(dialog, [file("shot.png")]);
  await settle();
  expect(dialog.textContent).toContain("Your storage is full");
  click(dialog, "Try shot.png again");
  await settle();
  expect(upload).toHaveBeenCalledTimes(2);
  click(dialog, "Remove shot.png");
  expect(dialog.textContent).not.toContain("shot.png");
});

it("asks before closing a dialog with content", async () => {
  const container = await showFeed(fakeServices(), [post(1)], { composer: {} });
  click(container, "What are you thinking about, Person?");
  const composer = openDialog(container);
  type(composer.querySelector("textarea")!, "Hello");
  click(composer, "Close");
  const question = openDialog(container);
  expect([question.getAttribute("role"), question.textContent]).toEqual(["alertdialog", expect.stringContaining("Discard this draft?")]);
  click(question, "Keep writing");
  expect([openDialog(container), composer.querySelector("textarea")!.value]).toEqual([composer, "Hello"]);
  click(composer, "Close");
  click(openDialog(container), "Discard");
  expect(container.querySelector("dialog[open]")).toBeNull();
  click(container, "What are you thinking about, Person?");
  expect(openDialog(container).querySelector("textarea")!.value).toBe("");
});

it("brings a draft back after a reload, until it is posted", async () => {
  const create = vi.fn(async () => post(9, { isMine: true }));
  const reload = async () => {
    // Inside of the framework, for what a simulated browser cannot do.
    (screen.router as unknown as { entries: { save(): void } }).entries.save();
    screen.dispose();
    // The browser keeps the state of the entry, which the helper would clear.
    vi.spyOn(history, "replaceState").mockImplementationOnce(() => {});
    return showFeed(fakeServices({ posts: { create } }), [post(1)], { composer: {} });
  };
  let container = await showFeed(fakeServices(), [post(1)], { composer: {} });
  click(container, "What are you thinking about, Person?");
  type(openDialog(container).querySelector("textarea")!, "Half a thought");
  click(openDialog(container), "Forest");

  container = await reload();
  click(container, "Half a thought");
  expect(byName(openDialog(container), "Forest").getAttribute("aria-pressed")).toBe("true");
  click(openDialog(container), "Post");
  await settle();
  expect(create).toHaveBeenCalledWith(expect.objectContaining({ text: "Half a thought", background: "forest" }));

  container = await reload();
  expect(byName(container, "What are you thinking about, Person?")).toBeTruthy();
});

it("keeps the question open with a message when deleting fails", async () => {
  const remove = vi.fn().mockRejectedValueOnce(new Error("cut off")).mockResolvedValueOnce(undefined);
  const container = await showFeed(fakeServices({ posts: { remove } }), [post(1, { isMine: true })]);
  container.querySelector<HTMLElement>("[aria-haspopup=menu]")!.click();
  flushSync();
  click(container, "Delete post");
  click(openDialog(container), "Delete");
  await settle();
  expect(openDialog(container).querySelector("[role=alert]")!.textContent).toContain("That did not work");
  click(openDialog(container), "Delete");
  await settle();
  expect([container.querySelector("dialog[open]"), container.querySelectorAll("[role=article]").length]).toEqual([null, 0]);
});

it("offers newer posts on top without moving the list", async () => {
  const services = fakeServices({ comments: { list: async () => page([comment(1)]) } });
  const source = vi.fn().mockResolvedValueOnce(page([post(1)])).mockResolvedValueOnce(page([post(3), post(2), post(1)]));
  const vm = new FeedViewModel(services.store, source);
  await settle();
  vi.stubGlobal("scrollTo", vi.fn());
  screen = renderPosts(() => FeedList(vm, remember(() => new PostOverlays(services)), "Nothing"));
  const count = () => screen.container.querySelectorAll("[role=article]").length;
  vm.lookForNewer(0);
  await settle();
  expect(count()).toBe(1);
  click(screen.container, "See 2 new posts");
  expect([count(), screen.container.textContent!.includes("new post")]).toEqual([3, false]);
});

const showStories = async (...items: ReturnType<typeof story>[]) => {
  const services = fakeServices();
  const vm = new StoriesViewModel({ trays: async () => [tray(2, items)], markSeen: async () => {}, create: async () => story(9), remove: async () => {} }, services.notify);
  screen = renderPosts(() => StorySection(vm, services.createUploads));
  await settle();
  click(screen.container, "New story by Person 2");
  await settle();
  return openDialog(screen.container);
};

it("a video story pauses with the space bar, keeps its sound setting, and goes on when it ends", async () => {
  const dialog = await showStories(story(1, { media: video(5), text: null, background: null }), story(2, { media: video(6), text: null, background: null }));
  const current = () => dialog.querySelector("video")!;
  expect([current().paused, current().muted]).toEqual([false, false]);
  press(dialog, " ");
  await settle();
  expect(current().paused).toBe(true);
  press(dialog, " ");
  press(dialog, "m");
  await settle();
  expect([current().paused, current().muted]).toEqual([false, true]);
  playback.advance(current(), 60_000);
  await settle();
  expect([current().getAttribute("src"), current().paused, current().muted]).toEqual(["/m/6.mp4", false, true]);
  playback.fail(current(), "decode");
  await settle();
  expect(dialog.textContent).toContain("cannot be played");
});

it("a video story plays without sound where the browser does not allow it", async () => {
  playback.setBlocksSound(true);
  const dialog = await showStories(story(1, { media: video(5), text: null, background: null }));
  await settle();
  const [current] = dialog.querySelectorAll("video");
  expect([current.paused, current.muted]).toEqual([false, true]);
  expect(byName(dialog, "Turn on sound")).toBeTruthy();
});
