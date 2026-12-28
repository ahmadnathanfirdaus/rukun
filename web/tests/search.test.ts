import { clearStoredState } from "compose-typescript/storage";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushSync } from "compose-typescript";
import type { GroupSummary, Page, SearchResults } from "rukun-contract";
import { createRecentSearchesStorage } from "../src/data/search/recent-searches-storage.ts";
import { withRecent } from "../src/domain/search/recent-searches.ts";
import { searchPath, toSearchType, type SearchRepository, type SearchSuggestions, type SearchType } from "../src/domain/search/search.ts";
import { SearchBoxViewModel } from "../src/presentation/search/search-box-view-model.ts";
import { SearchBox } from "../src/presentation/search/search-box.ts";
import type { SearchFieldView } from "../src/presentation/search/search-box-state.ts";
import { SearchField } from "../src/presentation/search/search-field.ts";
import { SearchResultsView } from "../src/presentation/search/search-screen.ts";
import { SearchViewModel } from "../src/presentation/search/search-view-model.ts";
import { person, post, renderSignedIn, settle } from "./support.ts";

const group = (id: number): GroupSummary => ({
  id, slug: `group-${id}`, name: `Group ${id}`, coverUrl: `/g/${id}.svg`, isPrivate: false, category: "hobby", memberCount: 1200, membership: "none", accent: null,
});
const PAUSE = 200;

let screen: ReturnType<typeof renderSignedIn> | null = null;
beforeEach(() => {
  vi.useFakeTimers();
  void clearStoredState();
  localStorage.clear();
});
afterEach(() => {
  screen?.dispose();
  screen = null;
  vi.useRealTimers();
});
const pass = async (millis: number) => {
  await vi.advanceTimersByTimeAsync(millis);
  flushSync();
};
const createBox = (suggest: (query: string) => Promise<SearchSuggestions>) => {
  const recent = createRecentSearchesStorage(1);
  const spy = vi.fn(suggest);
  return { recent, suggest: spy, vm: new SearchBoxViewModel({ suggest: spy }, recent) };
};

describe("search addresses and history", () => {
  it("builds and reads the address", () => {
    expect(searchPath("coffee & tea")).toBe("/search?q=coffee+%26+tea");
    expect(searchPath("coffee", "groups")).toBe("/search?q=coffee&type=groups");
    expect([toSearchType("posts"), toSearchType("other"), toSearchType(null)]).toEqual(["posts", "all", "all"]);
  });
  it("keeps recent searches short, newest first, and per person", () => {
    expect(withRecent(["coffee", "tea"], " Tea ")).toEqual(["Tea", "coffee"]);
    expect(withRecent(["1", "2", "3", "4", "5", "6", "7", "8"], "9")).toHaveLength(8);
    createRecentSearchesStorage(1).save(["coffee"]);
    expect(createRecentSearchesStorage(1).load()).toEqual(["coffee"]);
    expect(createRecentSearchesStorage(2).load()).toEqual([]);
    // What was stored before there was compose-typescript/storage.
    localStorage.setItem("rukun-recent-searches:3", '["tea",7]');
    localStorage.setItem("rukun-recent-searches:4", "{broken");
    expect([createRecentSearchesStorage(3).load(), createRecentSearchesStorage(4).load()]).toEqual([["tea"], []]);
  });
});

describe("SearchBoxViewModel", () => {
  it("remembers searches, forgets one or all, and notices those of another tab", () => {
    const { vm, recent } = createBox(async () => ({ people: [], groups: [] }));
    vm.remember("coffee");
    recent.save(["tea", ...recent.load()]);
    vm.remember("rain");
    expect(vm.recent.value).toEqual(["rain", "tea", "coffee"]);
    vm.forget("tea");
    expect([vm.recent.value, recent.load()]).toEqual([["rain", "coffee"], ["rain", "coffee"]]);
    vm.forgetAll();
    expect([vm.recent.value, recent.load()]).toEqual([[], []]);
  });
});

describe("SearchField", () => {
  const found = async (_query: string): Promise<SearchSuggestions> => ({ people: [person(2)], groups: [group(3)] });
  /** The code of the search has arrived already, as after the first use. */
  const open = async (current = "", suggest = found) => {
    const box = createBox(suggest);
    const onOpen = vi.fn();
    screen = renderSignedIn(() => SearchBox({ current, onOpen, loadField: async () => (state, p) => SearchField(box.vm, state, p) }));
    button("Search Rukun").dispatchEvent(new Event("pointerenter"));
    await pass(0);
    const input = screen.container.querySelector<HTMLInputElement>("[role=combobox]")!;
    const press = (key: string) => {
      const event = new KeyboardEvent("keydown", { key, cancelable: true, bubbles: true });
      input.dispatchEvent(event);
      flushSync();
      return event.defaultPrevented;
    };
    const type = (text: string) => {
      input.value = text;
      input.dispatchEvent(new Event("input"));
      flushSync();
    };
    return { ...box, onOpen, input, press, type };
  };
  const options = () => [...screen!.container.querySelectorAll<HTMLElement>("[role=option]")];
  const texts = () => options().map((o) => o.textContent);
  const button = (name: string) => screen!.container.querySelector<HTMLElement>(`button[aria-label="${name}"]`)!;

  it("waits for a pause in typing, asks once, and marks what matches", async () => {
    const { input, type, suggest } = await open();
    input.focus();
    type("p"); type("pe"); type("per ");
    expect(texts()).toEqual(["Search for “per”"]);
    await pass(PAUSE);
    expect(suggest.mock.calls.map(([q]) => q)).toEqual(["per"]);
    expect(texts()).toEqual(["Person 2", "Group 3Group", "Search for “per”"]);
    expect([...options()[0].querySelectorAll("mark")].map((m) => m.textContent)).toEqual(["Per"]);
  });

  it("is a combobox that works with the keyboard", async () => {
    const { input, press, type, onOpen, recent } = await open();
    input.focus();
    type("per");
    await pass(PAUSE);
    expect(press("ArrowDown")).toBe(true);
    expect(input.getAttribute("aria-activedescendant")).toBe(options()[0].id);
    expect(options()[0].getAttribute("aria-selected")).toBe("true");
    expect(press("a")).toBe(false);
    press("Enter");
    expect(onOpen).toHaveBeenCalledWith("/person.2");
    expect([options().length, input.getAttribute("aria-expanded"), input.value, recent.load()]).toEqual([0, "false", "", []]);
  });

  it("goes to the results with Enter, also before there are suggestions or without them", async () => {
    const { input, press, type, onOpen, recent } = await open("", async () => { throw new Error("cut off"); });
    input.focus();
    press("Enter");
    expect(onOpen).not.toHaveBeenCalled();
    type(" coffee ");
    await pass(PAUSE);
    expect(texts()).toEqual(["Search for “coffee”"]);
    press("Enter");
    expect(onOpen).toHaveBeenCalledWith("/search?q=coffee");
    expect([recent.load(), input.value]).toEqual([["coffee"], "coffee"]);
  });

  it("offers recent searches, which can be removed one by one with the keyboard", async () => {
    const { input, vm, onOpen, recent } = await open();
    for (const text of ["rain", "tea", "coffee"]) vm.remember(text);
    input.focus();
    flushSync();
    expect(texts()).toEqual(["coffee", "tea", "rain"]);
    button("Remove the search “tea”").focus();
    button("Remove the search “tea”").click();
    expect([texts(), recent.load()]).toEqual([["coffee", "rain"], ["coffee", "rain"]]);
    expect(document.activeElement).toBe(button("Remove the search “rain”"));
    button("Remove the search “rain”").click();
    button("Remove the search “coffee”").click();
    expect(document.activeElement).toBe(input);
    expect(screen!.container.textContent).toContain("No recent searches");
    vm.remember("coffee");
    flushSync();
    options()[0].click();
    expect(onOpen).toHaveBeenCalledWith("/search?q=coffee");
  });

  it("follows the search page, and closes with Escape or when focus leaves", async () => {
    const { input, press, suggest } = await open("coffee");
    expect(input.value).toBe("coffee");
    expect(suggest).not.toHaveBeenCalled();
    input.focus();
    flushSync();
    expect(options()).toHaveLength(1);
    press("Escape");
    expect([options().length, input.value]).toEqual([0, "coffee"]);
    press("ArrowDown");
    expect(options()).toHaveLength(1);
    input.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: document.body }));
    flushSync();
    expect(options()).toHaveLength(0);
  });

  it("opens from an icon on narrow screens and gives focus back", async () => {
    const { input } = await open();
    button("Search Rukun").click();
    expect([document.activeElement, screen!.container.querySelector('button[aria-label="Search Rukun"]')]).toEqual([input, null]);
    button("Close search").click();
    expect(document.activeElement).toBe(button("Search Rukun"));
  });
});

describe("the field while the search is still downloading", () => {
  const inputs = () => [...screen!.container.querySelectorAll<HTMLInputElement>("[role=combobox]")];
  const open = (load?: () => Promise<void>) => {
    const box = createBox(async () => ({ people: [person(2)], groups: [] }));
    const onOpen = vi.fn();
    let arrive = () => {};
    const loadField = vi.fn(async (): Promise<SearchFieldView> => {
      await (load?.() ?? new Promise<void>((done) => { arrive = done; }));
      return (state, p) => SearchField(box.vm, state, p);
    });
    screen = renderSignedIn(() => SearchBox({ current: "", onOpen, loadField }));
    const type = (text: string) => {
      const [input] = inputs();
      input.value = text;
      input.dispatchEvent(new Event("input"));
      flushSync();
    };
    const press = (key: string) => {
      inputs()[0].dispatchEvent(new KeyboardEvent("keydown", { key, cancelable: true, bubbles: true }));
      flushSync();
    };
    return { ...box, onOpen, loadField, type, press, arrive: async () => { arrive(); await pass(0); } };
  };

  it("takes over every letter, the caret, and the focus", async () => {
    const { loadField, type, arrive, suggest } = open();
    const [simple] = inputs();
    expect(loadField).not.toHaveBeenCalled();
    simple.focus();
    flushSync();
    expect(loadField).toHaveBeenCalledOnce();
    type("pe");
    type("pers");
    simple.setSelectionRange(2, 2);
    await arrive();
    const [input, ...others] = inputs();
    expect([others.length, input === simple, input.value, input.selectionStart, document.activeElement === input]).toEqual([0, false, "pers", 2, true]);
    await pass(PAUSE);
    expect(suggest.mock.calls).toEqual([["pers", expect.any(AbortSignal)]]);
    expect(screen!.container.querySelectorAll("[role=option]")).toHaveLength(2);
  });

  it("searches with Enter before it is there, and still remembers that", async () => {
    const { type, press, onOpen, arrive, recent } = open();
    inputs()[0].focus();
    type(" coffee ");
    press("Enter");
    expect([onOpen.mock.calls, recent.load()]).toEqual([[["/search?q=coffee"]], []]);
    await arrive();
    expect([recent.load(), inputs()[0].value]).toEqual([["coffee"], "coffee"]);
  });

  it("waits for a word that an input method is still working on", async () => {
    const { type, arrive } = open();
    const [simple] = inputs();
    simple.focus();
    simple.dispatchEvent(new Event("compositionstart"));
    type("ni");
    await arrive();
    expect([inputs()[0] === simple, document.activeElement === simple]).toEqual([true, true]);
    type("你");
    simple.dispatchEvent(new Event("compositionend"));
    await pass(0);
    expect([inputs().length, inputs()[0] === simple, inputs()[0].value]).toEqual([1, false, "你"]);
  });

  it("does not open a list for someone who has left again", async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("min-width"), addEventListener() {}, removeEventListener() {} }));
    const { type, arrive } = open();
    inputs()[0].focus();
    type("per");
    inputs()[0].blur();
    await arrive();
    expect([inputs()[0].getAttribute("aria-expanded"), inputs()[0].value]).toEqual(["false", "per"]);
    vi.unstubAllGlobals();
  });

  it("keeps working when the download fails, and tries again the next time", async () => {
    let online = false;
    const { type, press, loadField, onOpen } = open(async () => { if (!online) throw new Error("cut off"); });
    inputs()[0].focus();
    await pass(0);
    type("tea");
    press("Enter");
    await pass(0);
    expect(onOpen).toHaveBeenCalledWith("/search?q=tea");
    expect(loadField).toHaveBeenCalledTimes(2);
    online = true;
    screen!.container.querySelector("button")!.dispatchEvent(new Event("pointerenter"));
    await pass(0);
    expect(inputs()[0].getAttribute("aria-controls")).toBeNull();
    inputs()[0].focus();
    flushSync();
    expect(inputs()[0].getAttribute("aria-expanded")).toBe("true");
  });

  it("covers a narrow screen at once, with the focus in the field, and closes again", () => {
    open();
    const opener = () => screen!.container.querySelector<HTMLElement>('button[aria-label="Search Rukun"]');
    opener()!.click();
    expect([document.activeElement, opener()]).toEqual([inputs()[0], null]);
    screen!.container.querySelector<HTMLElement>('button[aria-label="Close search"]')!.click();
    flushSync();
    expect(document.activeElement).toBe(opener());
  });
});

describe("search page", () => {
  const page = <T>(items: T[], nextCursor: string | null = null): Page<T> => ({ items, nextCursor });
  const results = (more: Partial<SearchResults> = {}): SearchResults => ({
    people: page([2, 3, 4, 5, 6].map((id) => person(id)), "5"), groups: page([group(3)]), posts: page([post(9)], "9"), ...more,
  });
  const open = async (type: SearchType, more: Partial<SearchRepository> = {}) => {
    vi.useRealTimers();
    const repository = {
      overview: vi.fn(async () => results()),
      people: vi.fn(async (_query: string, { cursor }: { cursor: string | null }) => (cursor ? page([person(7)]) : page([2, 3].map((id) => person(id)), "3"))),
      groups: vi.fn(async () => page([group(3)])),
      posts: vi.fn(async () => page([post(10)])),
      ...more,
    };
    const vm = new SearchViewModel("per", repository);
    screen = renderSignedIn(() => SearchResultsView(vm, type), "/search?q=per");
    await settle();
    return { vm, repository };
  };
  const text = () => screen!.container.textContent!;

  it("previews every kind, with a link to the rest where there is more", async () => {
    const { vm, repository } = await open("all");
    expect(text()).toContain("Person 6");
    expect(screen!.container.querySelector('a[href="/search?q=per&type=people"]')).toBeTruthy();
    expect(screen!.container.querySelector('a[href="/search?q=per&type=groups"]')).toBeNull();
    expect(screen!.container.querySelector('a[href="/groups/group-3"]')!.textContent).toMatch(/1\.2K members/);
    expect(repository.people).not.toHaveBeenCalled();
    // The posts go on where the overview stopped.
    const { signal } = new AbortController();
    expect((await vm.posts(null, signal)).nextCursor).toBe("9");
    expect((await vm.posts("9", signal)).items.map((p) => p.id)).toEqual([10]);
    expect(repository.posts).toHaveBeenCalledExactlyOnceWith("per", { cursor: "9", signal });
  });

  it("shows one kind page after page, without asking for the others", async () => {
    const { vm, repository } = await open("people");
    expect(text()).toContain("Person 3");
    vm.people.loadMore();
    await settle();
    expect(text()).toContain("Person 7");
    for (const other of [repository.overview, repository.groups, repository.posts]) expect(other).not.toHaveBeenCalled();
  });

  it("explains empty and failed searches", async () => {
    await open("groups", { groups: async () => page([]) });
    expect(text()).toContain("No results for “per”");
    expect(screen!.container.querySelector("h2")).toBeNull();
    screen!.dispose();
    let online = false;
    const { vm } = await open("all", { overview: async () => { if (!online) throw new Error("cut off"); return results(); } });
    expect(text()).toContain("Try again");
    online = true;
    vm.load();
    await settle();
    expect(text()).toContain("Person 2");
  });
});
