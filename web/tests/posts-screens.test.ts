import { createManualFrameClock, flushSync, mutableStateOf, remember, setFrameClock } from "compose-typescript";
import type { TestScreen } from "compose-typescript/testing";
import type { Post } from "rukun-contract";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { FeedList } from "../src/presentation/posts/feed/feed-list.ts";
import { FeedViewModel } from "../src/presentation/posts/feed/feed-view-model.ts";
import { PostScreen } from "../src/presentation/posts/feed/post-screen.ts";
import { HomeScreen } from "../src/presentation/posts/home/home-screen.ts";
import { PostFeed } from "../src/presentation/posts/post-feed.ts";
import { PostOverlays, type PostServices } from "../src/presentation/posts/store/post-overlays.ts";
import { StoriesViewModel } from "../src/presentation/posts/stories/stories-view-model.ts";
import { byName, click, comment, fakeServices, loadParts, page, photo, press, renderPosts, story, tray, type } from "./posts-support.ts";
import { post, settle, summary } from "./support.ts";

// The columns next to the feed belong to other features and would load their own data.
vi.mock("../src/presentation/communities/seams.ts", () => ({ GroupShortcuts: () => {}, UpcomingEvents: () => {} }));
vi.mock("../src/presentation/messages/seams.ts", () => ({ ContactList: () => {} }));

beforeAll(loadParts);

let screen: TestScreen;
/** Spots watched by OnVisible, so a test can scroll to the end of the list. */
let scrollToEnd = () => {};
beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", class {
    constructor(callback: (entries: object[]) => void) { scrollToEnd = () => callback([{ isIntersecting: true }]); }
    observe() {}
    disconnect() {}
  });
});
afterEach(() => {
  setFrameClock(null);
  screen.dispose();
  vi.unstubAllGlobals();
});

const showFeed = async (services: PostServices, items: Post[], options = {}) => {
  const vm = new FeedViewModel(services.store, async () => page(items), options);
  await settle();
  screen = renderPosts(() => FeedList(vm, remember(() => new PostOverlays(services)), "Nothing"));
  return screen.container;
};

describe("feed", () => {
  it("goes from loading to posts, loads more at the end, and can retry", async () => {
    let fail = true;
    const services = fakeServices();
    const source = vi.fn(async (cursor: string | null) => {
      if (!cursor) return page([post(1)], "c");
      if (fail) throw new Error("cut off");
      return page([post(2)]);
    });
    const vm = new FeedViewModel(services.store, source);
    screen = renderPosts(() => FeedList(vm, remember(() => new PostOverlays(services)), "Nothing"));
    const { container } = screen;
    expect(container.querySelector("[role=status]")).not.toBeNull();
    await settle();
    expect(container.querySelectorAll("[role=article]")).toHaveLength(1);
    scrollToEnd();
    await settle();
    expect(container.querySelector("[role=alert]")).not.toBeNull();
    fail = false;
    click(container, "Coba lagi");
    await settle();
    expect(container.querySelectorAll("[role=article]")).toHaveLength(2);
    expect(container.textContent).toContain("Anda sudah melihat semuanya");
  });

  it("shows the empty text", async () => {
    expect((await showFeed(fakeServices(), [])).textContent).toContain("Nothing");
  });

  it("only touches the card whose post changed", async () => {
    const services = fakeServices({ posts: { react: () => new Promise(() => {}) } });
    const container = await showFeed(services, [post(1), post(2)]);
    await settle(); // The pictures of the people cannot be loaded here, and give way to initials.
    const [first, second] = [...container.querySelectorAll("[role=article]")].map((card) => {
      const observer = new MutationObserver(() => {});
      observer.observe(card, { attributes: true, childList: true, subtree: true, characterData: true });
      return observer;
    });
    services.store.react(services.store.find(1)!, "like");
    flushSync();
    expect(byName(container, "Reaksi Anda: Suka")).toBeTruthy();
    expect(first.takeRecords().length).toBeGreaterThan(0);
    expect(second.takeRecords()).toHaveLength(0);
  });
});

it("PostFeed works with only a source, as other features use it", async () => {
  screen = renderPosts(() => PostFeed({ source: async () => page([post(1)]), emptyTitle: "Nothing" }));
  await settle();
  expect(screen.container.querySelectorAll("[role=article]")).toHaveLength(1);
  expect(screen.container.querySelector("[aria-haspopup=dialog]")).toBeNull();
});

describe("post card", () => {
  it("links to the post, its author, its group, and hashtags", async () => {
    const container = await showFeed(fakeServices(), [
      post(1, { text: "Morning #coffee https://example.org", group: { slug: "coffee", name: "Coffee Lovers" }, feeling: "happy", location: "Bandung" }),
    ]);
    const links = [...container.querySelectorAll("[role=article] a")].map((a) => a.getAttribute("href"));
    expect(links).toEqual(expect.arrayContaining(["/posts/1", "/person.2", "/groups/coffee", "/search?q=%23coffee", "https://example.org"]));
    expect(container.textContent).toContain("merasa bahagia di Bandung");
  });

  it("folds long text until asked", async () => {
    const container = await showFeed(fakeServices(), [post(1, { text: `${"word ".repeat(150)}end` })]);
    expect(container.textContent).not.toContain("end");
    click(container, "Lihat selengkapnya");
    expect(container.textContent).toContain("end");
  });

  it("shows five tiles for more photos, and the viewer follows the arrow keys", async () => {
    const container = await showFeed(fakeServices(), [post(1, { media: [1, 2, 3, 4, 5, 6, 7].map((id) => photo(id)) })]);
    expect(container.textContent).toContain("+2");
    click(container, "Buka foto 5 dari 7");
    const dialog = container.querySelector("dialog[open] [data-k-viewer-stage]")!.parentElement!;
    // The neighbours are there as well, out of reach.
    const shown = () => dialog.querySelector("[data-k-viewer-stage] > :not([inert]) img")!.getAttribute("src");
    expect(shown()).toBe("/m/5.svg");
    press(dialog, "ArrowRight");
    press(dialog, "ArrowRight");
    press(dialog, "ArrowRight");
    expect(shown()).toBe("/m/7.svg");
    press(dialog, "ArrowLeft");
    expect(shown()).toBe("/m/6.svg");
  });

  it("shows the original of a share, and a note once it is gone", async () => {
    const services = fakeServices({ posts: { remove: async () => {} } });
    const container = await showFeed(services, [post(5, { shared: post(1, { text: "Original" }) }), post(6, { shared: "unavailable" })]);
    const [first, second] = container.querySelectorAll("[role=article]");
    expect(first.textContent).toContain("Original");
    expect(second.textContent).toContain("Kiriman asli tidak tersedia");
    await services.store.remove(services.store.find(1)!);
    flushSync();
    expect(first.textContent).toContain("Kiriman asli tidak tersedia");
  });

  it("offers editing and deleting only for own posts, and deletes after asking", async () => {
    const remove = vi.fn(async () => {});
    const container = await showFeed(fakeServices({ posts: { remove } }), [post(1, { isMine: true }), post(2)]);
    const menus = [...container.querySelectorAll<HTMLElement>("[aria-haspopup=menu]")];
    menus[1].click();
    flushSync();
    expect(container.querySelectorAll("[role=menuitem]")).toHaveLength(2);
    menus[1].click();
    menus[0].click();
    flushSync();
    click(container, "Hapus kiriman");
    const dialog = container.querySelector<HTMLElement>("dialog[open]")!;
    expect(remove).not.toHaveBeenCalled();
    click(dialog, "Hapus");
    await settle();
    expect(remove).toHaveBeenCalledWith(1);
    expect(container.querySelectorAll("[role=article]")).toHaveLength(1);
  });

  it("shares public posts only, and always the original", async () => {
    const create = vi.fn(async () => post(9, { shared: post(1, { shareCount: 1 }), isMine: true }));
    const container = await showFeed(fakeServices({ posts: { create } }), [post(5, { shared: post(1) }), post(6, { audience: "friends" })]);
    const [first, second] = container.querySelectorAll("[role=article]");
    expect([...second.querySelectorAll("button")].some((b) => b.textContent === "Bagikan")).toBe(false);
    click(first, "Bagikan");
    const dialog = container.querySelector<HTMLElement>("dialog[open]")!;
    type(byName(dialog, "Tambahkan pesan (opsional)"), "Nice");
    click(dialog, "Bagikan sekarang");
    await settle();
    expect(create).toHaveBeenCalledWith({ text: "Nice", audience: "friends", sharedPostId: 1 });
    expect(container.querySelector("dialog[open]")).toBeNull();
  });

  it("edits the text through the dialog", async () => {
    const update = vi.fn(async (_id: number, change: Partial<Post>) => post(1, { ...change, isMine: true, editedAt: new Date().toISOString() }));
    const container = await showFeed(fakeServices({ posts: { update } }), [post(1, { isMine: true })]);
    container.querySelector<HTMLElement>("[aria-haspopup=menu]")!.click();
    flushSync();
    click(container, "Edit kiriman");
    const dialog = container.querySelector<HTMLElement>("dialog[open]")!;
    type(byName(dialog, "Isi kiriman"), "  ");
    expect(byName(dialog, "Simpan").hasAttribute("disabled")).toBe(true);
    type(byName(dialog, "Isi kiriman"), "New version");
    click(dialog, "Simpan");
    await settle();
    expect(container.querySelector("[role=article]")!.textContent).toContain("New version");
    expect(container.querySelector("dialog[open]")).toBeNull();
  });
});

describe("reactions", () => {
  const show = async () => {
    const react = vi.fn(async (_id: number, kind: string | null) => ({ total: kind ? 1 : 0, top: kind ? [kind] : [], mine: kind }));
    const container = await showFeed(fakeServices({ posts: { react } }), [post(1)]);
    return { react, container };
  };

  it("likes and takes back with a click", async () => {
    const { react, container } = await show();
    click(container, "Suka");
    await settle();
    click(container, "Reaksi Anda: Suka");
    await settle();
    expect(react.mock.calls).toEqual([[1, "like"], [1, null]]);
  });

  it("can be chosen with the keyboard, and Escape closes the picker", async () => {
    const { react, container } = await show();
    const like = byName(container, "Suka");
    vi.spyOn(like, "matches").mockReturnValue(true);
    like.focus();
    flushSync();
    const options = [...container.querySelectorAll<HTMLElement>("[data-reaction]")];
    expect(options.map((o) => o.getAttribute("aria-label"))).toEqual(["Suka", "Cinta", "Peduli", "Haha", "Wow", "Sedih", "Marah"]);
    press(like, "ArrowRight");
    press(options[0], "ArrowRight");
    expect(document.activeElement).toBe(options[1]);
    options[1].click();
    await settle();
    expect(react).toHaveBeenCalledWith(1, "love");
    expect(document.activeElement).toBe(byName(container, "Reaksi Anda: Cinta"));
    expect(container.querySelector("[data-reaction]")).toBeNull();
    like.blur();
    like.focus();
    flushSync();
    press(like, "Escape");
    expect(container.querySelector("[data-reaction]")).toBeNull();
  });

  it("lets the icon spring after a click, but not with reduced motion", async () => {
    const clock = createManualFrameClock();
    setFrameClock(clock);
    const swell = async (label: string) => {
      const { container } = await show();
      click(container, label);
      const icon = () => byName(container, "Reaksi Anda: Suka").querySelector("svg")!.style.transform;
      clock.advanceBy(80);
      await settle();
      const moving = icon();
      clock.advanceBy(3000);
      await settle();
      return [moving, icon()];
    };
    const [moving, after] = await swell("Suka");
    expect([Number(moving.match(/scale\(([\d.]+)/)?.[1]) > 1.1, after]).toEqual([true, "none"]);
    screen.dispose();
    vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} }));
    expect(await swell("Suka")).toEqual(["none", "none"]);
  });

  it("lists names per reaction", async () => {
    const reactors = async () => [{ person: summary(4), kind: "wow" as const }, { person: summary(5), kind: "like" as const }];
    const container = await showFeed(fakeServices({ posts: { reactors } }), [post(1, { reactions: { total: 2, top: ["like", "wow"], mine: null } })]);
    click(container, "2 reaksi. Lihat siapa saja");
    await settle();
    const dialog = container.querySelector("dialog[open]")!;
    expect(dialog.querySelectorAll("li")).toHaveLength(2);
    [...dialog.querySelectorAll<HTMLElement>("[role=tab]")].find((t) => t.textContent === "Wow 1")!.click();
    flushSync();
    expect(dialog.querySelector("ul")!.textContent).toContain("Person 4");
  });
});

describe("comments", () => {
  it("open with the cursor in the field, send with Enter, and break lines with Shift+Enter", async () => {
    const add = vi.fn(async (_id: number, c: { text: string }) => comment(8, { text: c.text, canDelete: true }));
    const remove = vi.fn(async () => {});
    const container = await showFeed(fakeServices({ comments: { add, remove } }), [post(1)]);
    click(container, "Komentari");
    await settle();
    const field = byName(container, "Tulis komentar");
    expect(document.activeElement).toBe(field);
    type(field, "Great");
    press(field, "Enter", { shiftKey: true });
    expect(add).not.toHaveBeenCalled();
    press(field, "Enter");
    await settle();
    expect(container.querySelector("[role=article] section li")!.textContent).toContain("Great");
    expect(container.textContent).toContain("1 komentar");
    click(container, "Hapus");
    expect(remove).not.toHaveBeenCalled();
    click(container, "Hapus");
    await settle();
    expect(container.querySelector("[role=article] section li")).toBeNull();
  });

  it("opens replies one level deep", async () => {
    const list = async (_post: number, parentId: number | null) => page([parentId ? comment(3, { parentId, text: "Answer" }) : comment(2, { replyCount: 1 })]);
    const container = await showFeed(fakeServices({ comments: { list } }), [post(1, { commentCount: 2 })]);
    click(container, "2 komentar");
    await settle();
    click(container, "Lihat 1 balasan");
    await settle();
    expect(container.textContent).toContain("Answer");
    expect([...container.querySelectorAll("button")].filter((b) => b.textContent === "Balas")).toHaveLength(1);
    click(container, "Balas");
    expect(document.activeElement).toBe(byName(container, "Balas Person 3"));
  });
});

describe("composer", () => {
  it("publishes to the top of the feed", async () => {
    const create = vi.fn(async (draft: { text: string }) => post(9, { text: draft.text, isMine: true }));
    const container = await showFeed(fakeServices({ posts: { create } }), [post(1)], { composer: {} });
    click(container, "Apa yang Anda pikirkan, Person?");
    const dialog = container.querySelector<HTMLElement>("dialog[open]")!;
    expect(byName(dialog, "Kirim").hasAttribute("disabled")).toBe(true);
    type(dialog.querySelector("textarea")!, "Hello everyone");
    click(dialog, "Laut");
    click(dialog, "Kirim");
    await settle();
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ text: "Hello everyone", background: "ocean" }));
    expect(container.querySelector("[role=article]")!.textContent).toContain("Hello everyone");
    expect(container.querySelector("dialog[open]")).toBeNull();
  });
});

describe("single post", () => {
  it("opens the comments, and explains a missing post", async () => {
    const services = fakeServices({ posts: { find: async (id: number) => (id === 1 ? post(1) : null) }, comments: { list: async () => page([comment(1)]) } });
    screen = renderPosts(() => PostScreen(1, services));
    await settle();
    await settle();
    expect(screen.container.textContent).toContain("Comment 1");
    screen.dispose();
    screen = renderPosts(() => PostScreen(2, services));
    await settle();
    expect(screen.container.textContent).toContain("Kiriman ini tidak tersedia");
  });
});

describe("home", () => {
  it("keeps the feed when leaving and coming back, and plays stories with the keyboard", async () => {
    const services = fakeServices();
    const source = vi.fn(async () => page([post(1)]));
    const feed = new FeedViewModel(services.store, source, { composer: {} });
    const markSeen = vi.fn(async () => {});
    const stories = new StoriesViewModel({
      trays: async () => [tray(2, [story(1), story(2)])], markSeen, create: async () => story(9), remove: async () => {},
    }, services.notify);
    const visible = mutableStateOf(true);
    screen = renderPosts(() => { if (visible.value) HomeScreen(feed, stories, services); });
    const { container } = screen;
    await settle();
    visible.value = false;
    flushSync();
    visible.value = true;
    flushSync();
    expect(container.querySelectorAll("[role=article]")).toHaveLength(1);
    expect(source).toHaveBeenCalledOnce();

    click(container, "Cerita baru dari Person 2");
    const dialog = container.querySelector<HTMLElement>("dialog[open]")!;
    expect(dialog.textContent).toContain("Story 1");
    press(dialog, "ArrowRight");
    expect(dialog.textContent).toContain("Story 2");
    press(dialog, "ArrowLeft");
    click(dialog, "Cerita berikutnya");
    expect(dialog.textContent).toContain("Story 2");
    press(dialog, "ArrowRight");
    expect(container.querySelector("dialog[open]")).toBeNull();
    expect(markSeen.mock.calls).toEqual([[1], [2]]);
  });
});
