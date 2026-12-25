import { flushSync } from "compose-typescript";
import type { TestScreen } from "compose-typescript/testing";
import type { Post } from "rukun-contract";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FeedList } from "../src/presentation/posts/feed/feed-list.ts";
import { FeedViewModel, type FeedOptions } from "../src/presentation/posts/feed/feed-view-model.ts";
import { HomeScreen } from "../src/presentation/posts/home/home-screen.ts";
import * as parts from "../src/presentation/posts/parts.ts";
import { rememberPostOverlays, type PostOverlays, type PostServices } from "../src/presentation/posts/store/post-overlays.ts";
import { StoriesViewModel } from "../src/presentation/posts/stories/stories-view-model.ts";
import { byName, click, comment, defer, fakeServices, file, loadParts, page, photo, press, renderPosts, type } from "./posts-support.ts";
import { post, settle } from "./support.ts";

const seams = vi.hoisted(() => ({ loaded: 0 }));
vi.mock("../src/presentation/communities/seams.ts", () => {
  seams.loaded++;
  return { GroupShortcuts: () => {}, UpcomingEvents: () => {} };
});
vi.mock("../src/presentation/messages/seams.ts", () => ({ ContactList: () => {} }));
// Test browsers cannot open pictures.
vi.mock("../src/presentation/posts/media/prepare-media.ts", async (original) => ({
  ...(await original<object>()), prepareOnDevice: { photo: async (sent: File) => sent },
}));

let screen: TestScreen;
let overlays: PostOverlays;
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.stubGlobal("IntersectionObserver", class { observe() {} disconnect() {} });
});
afterEach(() => {
  screen.dispose();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const showFeed = async (services: PostServices, items: Post[], options: FeedOptions = {}) => {
  const vm = new FeedViewModel(services.store, async () => page(items), options);
  await settle();
  screen = renderPosts(() => {
    overlays = rememberPostOverlays(services);
    FeedList(vm, overlays, "Nothing");
  });
  return screen.container;
};
const openDialog = () => [...screen.container.querySelectorAll<HTMLElement>("dialog[open]")].at(-1) ?? null;
const hover = (el: Element) => el.dispatchEvent(new Event("pointerenter"));

// First, because a part that was downloaded once stays there for the tests after it.
it("a click before the code is there opens the dialog as soon as it is", async () => {
  const container = await showFeed(fakeServices(), [post(1)], { composer: {} });
  expect(container.querySelector("dialog")).toBeNull();
  click(container, "Apa yang Anda pikirkan, Person?");
  expect(openDialog()).toBeNull();
  await parts.Composer.preload();
  flushSync();
  expect(openDialog()!.querySelector("textarea")).not.toBeNull();
  click(openDialog()!, "Tutup");
  expect(openDialog()).toBeNull();
});

describe("photos", () => {
  const pictures = () => [...screen.container.querySelectorAll<HTMLElement>("[role=article] img[src^='/m/']")];

  it("leave their place in the post while the viewer shows them", async () => {
    const container = await showFeed(fakeServices(), [post(1, { media: [photo(4), photo(5)] }), post(2, { media: [photo(6)] })]);
    const before = pictures();
    hover(byName(container, "Buka foto 1 dari 2"));
    await parts.MediaViewer.preload();
    await settle();
    expect([overlays.photoTransition.value !== null, openDialog()]).toEqual([true, null]);
    click(container, "Buka foto 1 dari 2");
    expect(openDialog()).not.toBeNull();
    expect(pictures().map((picture) => picture.style.visibility)).toEqual(["hidden", "hidden", ""]);
    press(openDialog()!.querySelector("[data-k-viewer-stage]")!, "ArrowRight");
    click(openDialog()!, "Tutup");
    expect(pictures().map((picture) => picture.style.visibility)).toEqual(["", "", ""]);
    // The same elements all along, so no picture blinks.
    expect(pictures()).toEqual(before);
  });

  it("grow into the viewer, and the one in view goes back", async () => {
    await loadParts();
    const box = (width: number) => ({ left: 10, top: 10, right: 10 + width, bottom: 110, width, height: 100, x: 10, y: 10 }) as DOMRect;
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) { return box(this.closest("dialog") ? 300 : 100); });
    Object.defineProperty(document.documentElement, "clientWidth", { configurable: true, value: 400 });
    const flights: (string | null)[] = [];
    const real = Object.getOwnPropertyDescriptor(Element.prototype, "animate");
    Element.prototype.animate = function (this: Element) {
      if (this.parentElement?.closest("[popover]") && this.querySelector("img")) flights.push(this.querySelector("img")!.getAttribute("src"));
      return { cancel() {}, finished: new Promise(() => {}) } as unknown as Animation;
    };
    try {
      const container = await showFeed(fakeServices(), [post(1, { media: [photo(4), photo(5)] })]);
      hover(byName(container, "Buka foto 1 dari 2"));
      await settle();
      click(container, "Buka foto 1 dari 2");
      await settle();
      expect(new Set(flights)).toEqual(new Set(["/m/4.svg"]));
      flights.length = 0;
      press(openDialog()!.querySelector("[data-k-viewer-stage]")!, "ArrowRight");
      await settle();
      expect(flights).toEqual([]);
      click(openDialog()!, "Tutup");
      await settle();
      expect(new Set(flights)).toEqual(new Set(["/m/5.svg"]));
    } finally {
      if (real) Object.defineProperty(Element.prototype, "animate", real);
      else Reflect.deleteProperty(Element.prototype, "animate");
      Reflect.deleteProperty(document.documentElement, "clientWidth");
    }
  });
});

describe("comments", () => {
  it("are still there, with what was being written, after closing them", async () => {
    await loadParts();
    const list = vi.fn(async (_post: number, parentId: number | null) => page([parentId ? comment(3, { parentId, text: "Answer" }) : comment(2, { replyCount: 1 })]));
    const container = await showFeed(fakeServices({ comments: { list } }), [post(1, { commentCount: 2 })]);
    click(container, "2 komentar");
    await settle();
    click(container, "Lihat 1 balasan");
    await settle();
    type(byName(container, "Tulis komentar"), "Half a thought");
    click(container, "2 komentar");
    expect(container.textContent).not.toContain("Answer");
    click(container, "2 komentar");
    expect(container.textContent).toContain("Answer");
    expect([(byName(container, "Tulis komentar") as HTMLTextAreaElement).value, list.mock.calls.length]).toEqual(["Half a thought", 2]);
  });
});

describe("composer", () => {
  const paste = (files: File[]) => {
    const event = new Event("paste", { bubbles: true, cancelable: true });
    Object.defineProperty(event, "clipboardData", { value: { files, types: ["Files"] } });
    openDialog()!.dispatchEvent(event);
    flushSync();
  };

  it("sends photos in the order they were put in with the keyboard", async () => {
    await loadParts();
    let id = 0;
    const create = vi.fn(async () => post(9, { isMine: true }));
    const container = await showFeed(fakeServices({ posts: { create }, upload: async () => photo(++id) }), [post(1)], { composer: {} });
    click(container, "Apa yang Anda pikirkan, Person?");
    paste([file("a.png"), file("b.png"), file("c.png")]);
    await settle();
    const handle = openDialog()!.querySelector<HTMLElement>("[aria-label='Pindahkan c.png']")!;
    handle.focus();
    press(handle, " ");
    press(handle, "ArrowUp");
    press(handle, "ArrowUp");
    press(handle, " ");
    await settle();
    expect(document.activeElement!.getAttribute("aria-label")).toBe("Pindahkan c.png");
    click(openDialog()!, "Kirim");
    await settle();
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ mediaIds: [3, 1, 2] }));
  });

  it("holds the person on the page only when photos would be lost", async () => {
    await loadParts();
    const container = await showFeed(fakeServices({ upload: async () => photo(1) }), [post(1)], { composer: {} });
    click(container, "Apa yang Anda pikirkan, Person?");
    type(openDialog()!.querySelector("textarea")!, "Hello");
    const closing = () => {
      const event = new Event("beforeunload", { cancelable: true });
      dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(closing()).toBe(false);
    paste([file("a.png")]);
    await settle();
    expect(closing()).toBe(true);
    screen.router.navigate("/friends");
    flushSync();
    expect([openDialog()!.getAttribute("role"), location.pathname]).toEqual(["alertdialog", "/"]);
    click(openDialog()!, "Lanjut menulis");
    expect(openDialog()!.querySelector("textarea")!.value).toBe("Hello");
    screen.router.navigate("/friends");
    flushSync();
    click(openDialog()!, "Buang");
    await settle();
    expect([location.pathname, closing()]).toEqual(["/friends", false]);
  });
});

it("home loads the newest posts and stories again when asked, and leaves hidden columns alone", async () => {
  const services = fakeServices();
  const answer = defer<ReturnType<typeof page<Post>>>();
  const source = vi.fn().mockResolvedValueOnce(page([post(1)])).mockReturnValueOnce(answer.promise);
  const trays = vi.fn(async () => []);
  const feed = new FeedViewModel(services.store, source, { composer: {} });
  const stories = new StoriesViewModel({ trays, markSeen: vi.fn(), create: vi.fn(), remove: vi.fn() }, services.notify);
  screen = renderPosts(() => HomeScreen(feed, stories, services));
  await settle();
  click(screen.container, "Muat kiriman terbaru");
  expect([feed.isRefreshing, trays.mock.calls.length, screen.container.querySelectorAll("[role=article]").length]).toEqual([true, 2, 1]);
  answer.resolve(page([post(2), post(1)]));
  await settle();
  expect([feed.isRefreshing, screen.container.querySelectorAll("[role=article]").length, seams.loaded]).toEqual([false, 2, 0]);
});
