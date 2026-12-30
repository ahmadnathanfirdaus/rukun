import { Pager, flushSync, mutableStateOf, type LazyListState } from "compose-typescript";
import { createFakeClipboard, createFakeLocation, createFakeShare, restoreBrowser } from "compose-typescript/device/testing";
import type { Listing, ListingSummary, MediaItem } from "rukun-contract";
import { createFakePermissions } from "compose-typescript/permissions/testing";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { CITIES, nearestCity } from "../src/domain/places/cities.ts";
import { NO_FILTER, listingAddress, parseListingFilter, withCondition, type ListingFilter } from "../src/domain/communities/marketplace/listing-filter.ts";
import { parsePrice, validateListingDraft, type ListingDraft, type ListingRepository } from "../src/domain/communities/marketplace/listing.ts";
import { NO_LIMIT, toStops, withStops } from "../src/domain/communities/marketplace/price-scale.ts";
import { formatRupiah } from "../src/presentation/communities/marketplace/price.ts";
import ListingPage from "../src/presentation/pages/marketplace/[id].ts";
import MarketplacePage from "../src/presentation/pages/marketplace/index.ts";
import NewListingPage from "../src/presentation/pages/marketplace/new.ts";
import { LoadWhileScrolling } from "../src/presentation/communities/paged.ts";
import { messages } from "../src/presentation/shell/locals.ts";
import { buttonIn, loadParts, renderSignedIn, settle, summary, type } from "./communities-support.ts";

const { repository, openChatWith } = vi.hoisted(() => ({ repository: {} as Record<string, unknown>, openChatWith: vi.fn() }));
vi.mock("../src/di/communities.ts", () => ({ groups: {}, events: {}, listings: repository }));
vi.mock("../src/presentation/messages/seams.ts", () => ({ openChatWith }));
// Making a photo smaller needs a canvas, which the test browser does not have.
vi.mock("../src/presentation/shared/photo-quality.ts", async (original) => ({ ...(await original<object>()), preparePhoto: async (file: File) => file }));
vi.mock("../src/di/uploads.ts", () => ({
  createMediaUploads: () => ({ add: () => ({ status: "done", progress: 1, result: photo(1), pause() {}, resume() {}, retry() {}, cancel() {} }), manager: { remove() {}, dispose() {} } }),
}));

const photo = (id: number): MediaItem => ({ id, kind: "image", url: `/p/${id}.svg`, width: 900, height: 900, alt: "" });
const listing = (id: number, more: Partial<Listing> = {}): Listing => ({
  id, title: `Item ${id}`, price: 1_500_000, city: "Bandung", category: "home", coverUrl: "/l.svg", isSold: false, createdAt: new Date().toISOString(),
  description: "Still strong", condition: "good", media: [photo(1), photo(2)], seller: summary(8), sellerRating: { average: null, count: 0 }, isMine: false, ...more,
});
const page = (items: ListingSummary[]) => ({ items, nextCursor: null });
const use = (fake: Partial<ListingRepository>) => {
  for (const name of Object.keys(repository)) delete repository[name];
  Object.assign(repository, fake);
};
vi.mock("../src/di/uploads.ts", () => ({ createMediaUploads: () => ({ add: vi.fn(), manager: { remove: vi.fn(), dispose: vi.fn() } }) }));

beforeAll(loadParts);
beforeEach(() => { openChatWith.mockClear(); messages.dismiss(); });
afterEach(restoreBrowser);

describe("prices", () => {
  it("are written in rupiah for both languages", () => {
    expect(formatRupiah(1_500_000, "id").replace(/\s/g, " ")).toBe("Rp 1.500.000");
    expect(formatRupiah(1_500_000, "en").replace(/\s/g, " ")).toBe("Rp 1,500,000");
  });
  it("move along the stops of the slider without losing a typed amount", () => {
    expect(toStops({ minPrice: null, maxPrice: null })).toEqual({ start: 0, end: NO_LIMIT });
    const typed = { minPrice: 120_000, maxPrice: 700_000 };
    expect(toStops(typed)).toEqual({ start: 2, end: 4 });
    expect(withStops(typed, { start: 2, end: 6 })).toEqual({ minPrice: 120_000, maxPrice: 2_500_000 });
    expect(withStops(typed, { start: 0, end: NO_LIMIT })).toEqual({ minPrice: null, maxPrice: null });
    expect(toStops({ minPrice: 500_000, maxPrice: 500_000 })).toEqual({ start: 4, end: 5 });
  });
  it("are read the way people type them", () => {
    expect(["1500000", "1.500.000", "Rp 1,500,000", "0"].map(parsePrice)).toEqual([1_500_000, 1_500_000, 1_500_000, 0]);
    expect(["", "cheap", "-5", "12,5", "1.50", "999999999999999"].map(parsePrice)).toEqual([null, null, null, null, null, null]);
  });
});

describe("filter in the address", () => {
  const read = (search: string) => parseListingFilter((name) => new URLSearchParams(search).get(name));
  it("survives a round trip and ignores nonsense", () => {
    const filter: ListingFilter = { query: "kids bike", category: "family", conditions: ["new", "good"], minPrice: 0, maxPrice: 500_000 };
    expect(read(listingAddress(filter).split("?")[1])).toEqual(filter);
    expect(read("category=all&minPrice=abc&condition=broken")).toEqual(NO_FILTER);
    // The same choice is the same address, whatever the order.
    expect(listingAddress(read("condition=good,new"))).toBe("/marketplace?condition=new%2Cgood");
    expect(withCondition(withCondition(NO_FILTER, "good"), "new").conditions).toEqual(["new", "good"]);
    expect(withCondition(filter, "new").conditions).toEqual(["good"]);
    expect(listingAddress(NO_FILTER)).toBe("/marketplace");
  });
});

describe("marketplace page", () => {
  const open = async (url: string, search = vi.fn<ListingRepository["search"]>(async () => page([listing(1), listing(2, { price: 0, isSold: true })]))) => {
    use({ search });
    const screen = renderSignedIn(() => MarketplacePage(), url);
    await settle();
    const nameOf = (i: HTMLInputElement) => i.getAttribute("aria-label") ?? document.getElementById(i.getAttribute("aria-labelledby") ?? "")?.textContent;
    const field = (label: string) => [...screen.container.querySelectorAll<HTMLInputElement>("input:not([type=range])")].find((i) => nameOf(i) === label)!;
    return { ...screen, search, field, filters: () => search.mock.calls.map(([filter]) => filter) };
  };

  it("starts from the address and shows prices, free items, and sold ones", async () => {
    const { container, filters, field, dispose } = await open("/marketplace?query=table&maxPrice=2000000");
    expect(filters()).toEqual([{ ...NO_FILTER, query: "table", maxPrice: 2_000_000 }]);
    expect(field("Search listings").value).toBe("table");
    const cards = [...container.querySelectorAll("a[href^='/marketplace/']")].filter((a) => /\d$/.test(a.getAttribute("href")!)).map((a) => a.textContent!);
    expect(cards[0].replace(/\s/g, " ")).toContain("Rp 1,500,000");
    expect(cards[1]).toContain("Free");
    expect(cards[1]).toContain("Sold");
    dispose();
  });

  it("writes to the address after typing stops, and keeps the category", async () => {
    const { filters, field, dispose } = await open("/marketplace?category=home");
    type(field("Search listings"), "ta");
    type(field("Search listings"), "table ");
    expect(location.search).toBe("?category=home");
    await settle(450);
    await settle();
    expect(location.search).toBe("?category=home&query=table");
    expect(filters().slice(1)).toEqual([{ ...NO_FILTER, category: "home", query: "table" }]);
    expect(field("Search listings").value).toBe("table ");
    dispose();
  });

  it("does not search with a price range that makes no sense", async () => {
    const { container, search, field, dispose } = await open("/marketplace");
    type(field("Lowest"), "500,000");
    type(field("Highest"), "100,000");
    await settle(450);
    expect(container.querySelector("[role=alert]")!.textContent).toContain("above the highest");
    expect([location.search, search.mock.calls.length]).toEqual(["", 1]);
    type(field("Highest"), "900,000");
    await settle(450);
    expect(location.search).toBe("?minPrice=500000&maxPrice=900000");
    expect(field("Lowest").value).toBe("500,000");
    dispose();
  });

  it("searches once the price slider is let go", async () => {
    const { container, filters, field, dispose } = await open("/marketplace?minPrice=300000");
    const slider = [...container.querySelectorAll<HTMLInputElement>("input[type=range]")].at(-1)!;
    slider.value = "5";
    slider.dispatchEvent(new Event("input", { bubbles: true }));
    expect([field("Highest").value, location.search]).toEqual(["1,000,000", "?minPrice=300000"]);
    slider.dispatchEvent(new Event("change", { bubbles: true }));
    await settle();
    await settle();
    expect(filters().at(-1)).toEqual({ ...NO_FILTER, minPrice: 300_000, maxPrice: 1_000_000 });
    dispose();
  });

  it("starts empty with another filter, and takes a category chip back", async () => {
    const answers: (() => void)[] = [];
    const search = vi.fn<ListingRepository["search"]>(() => new Promise((done) => answers.push(() => done(page([listing(answers.length)])))));
    const { container, filters, dispose } = await open("/marketplace", search);
    answers[0]();
    await settle();
    expect(container.textContent).toContain("Item 1");
    buttonIn(container, "Hobbies").click();
    await settle();
    await settle();
    expect(container.textContent).not.toContain("Item 1");
    expect([location.search, filters().at(-1)!.category]).toEqual(["?category=hobbies", "hobbies"]);
    buttonIn(container, "Hobbies").click();
    await settle();
    await settle();
    expect(location.search).toBe("");
    dispose();
  });

  it("filters by several conditions with chips, and keeps the rest of the address", async () => {
    const { container, filters, dispose } = await open("/marketplace?category=home");
    for (const label of ["New", "Like new"]) {
      buttonIn(container, label).click();
      await settle();
      await settle();
    }
    expect(location.search).toBe("?category=home&condition=new%2Clike_new");
    expect(filters().at(-1)).toEqual({ ...NO_FILTER, category: "home", conditions: ["new", "like_new"] });
    expect(buttonIn(container, "New").getAttribute("aria-pressed")).toBe("true");
    expect(container.textContent).toContain("New · Like new");
    dispose();
  });

  it("follows links and clears every filter from an empty result", async () => {
    const { container, field, filters, dispose } = await open("/marketplace?query=dragon", vi.fn(async () => page([])));
    [...container.querySelectorAll<HTMLAnchorElement>("nav a")].find((a) => a.textContent === "Vehicles")!.click();
    await settle();
    await settle();
    expect(filters().at(-1)).toEqual({ ...NO_FILTER, query: "dragon", category: "vehicles" });
    buttonIn(container, "Clear all filters").click();
    await settle();
    await settle();
    expect([location.search, field("Search listings").value]).toEqual(["", ""]);
    expect(filters().at(-1)).toEqual(NO_FILTER);
    dispose();
  });
});

it("loads the next page when the last cards come into view", async () => {
  const source = vi.fn(async (cursor: string | null) => ({ items: Array.from({ length: 10 }, (_, i) => Number(cursor) + i), nextCursor: String(Number(cursor) + 10) }));
  const pager = new Pager({ scope: new AbortController().signal, source, itemKey: (n) => n, prefetchDistance: 3 });
  const visible = mutableStateOf(-1);
  const grid = { get layoutInfo() { return { visibleItemsInfo: visible.value < 0 ? [] : [{ index: visible.value }] }; } };
  const screen = renderSignedIn(() => LoadWhileScrolling(pager, grid as LazyListState));
  const seeUpTo = async (index: number) => { visible.value = index; await settle(); await settle(); };
  await seeUpTo(4);
  expect(source).toHaveBeenCalledTimes(1);
  await seeUpTo(6);
  expect(source).toHaveBeenCalledTimes(2);
  // A tall screen that shows everything keeps going.
  await seeUpTo(19);
  expect(source).toHaveBeenCalledTimes(3);
  screen.dispose();
});

describe("coming back from a listing", () => {
  it("finds the cards that were loaded before, without asking again", async () => {
    const search = vi.fn<ListingRepository["search"]>(async (_filter, cursor) => (cursor ? page([listing(3)]) : { items: [listing(1), listing(2)], nextCursor: "1_1" }));
    use({ search });
    const showsMarket = mutableStateOf(true);
    const screen = renderSignedIn(() => { if (showsMarket.value) MarketplacePage(); }, "/marketplace");
    await settle();
    buttonIn(screen.container, "Load more").click();
    await settle();
    const names = () => [...screen.container.querySelectorAll("ul[aria-label='Marketplace'] a")].map((a) => a.getAttribute("href"));
    expect(names()).toEqual(["/marketplace/1", "/marketplace/2", "/marketplace/3"]);
    // Inside of the framework, for what a simulated browser cannot do.
    const { entries } = screen.router as unknown as { entries: { next(isReplaced: boolean): unknown; switchPage(change: () => void): void } };
    // The test page has no history to go through, so this does what following a link and going back lead to.
    const visit = history.state;
    history.replaceState(entries.next(false), "", "/marketplace/3");
    entries.switchPage(() => { showsMarket.value = false; flushSync(); });
    expect(names()).toEqual([]);
    history.replaceState(visit, "", "/marketplace");
    entries.switchPage(() => { showsMarket.value = true; flushSync(); });
    await settle();
    expect([names().length, search.mock.calls.length]).toEqual([3, 2]);
    screen.dispose();
  });
});

describe("listing page", () => {
  const open = async (found: Listing | null, fake: Partial<ListingRepository> = {}) => {
    use({ find: async () => found, ...fake });
    const screen = renderSignedIn(() => ListingPage({ params: { id: "3" }, locale: "en", data: undefined }), "/marketplace/3");
    await settle();
    const click = (label: string) => { buttonIn(screen.container, label).click(); flushSync(); };
    return { ...screen, click, text: () => screen.container.textContent! };
  };

  it("lets a buyer look through photos and write to the seller", async () => {
    const screen = await open(listing(3));
    expect(buttonIn(screen.container, "Mark as sold")).toBeUndefined();
    const large = () => screen.container.querySelector("[aria-label^=Enlarge] img")!.getAttribute("src");
    screen.click("Next photo");
    expect(large()).toBe("/p/2.svg");
    screen.click("Next photo");
    expect(large()).toBe("/p/1.svg");
    screen.click("Enlarge Item 3, photo 1 of 2");
    await settle();
    const viewer = screen.container.querySelector<HTMLDialogElement>("dialog[aria-label='Photos of the item']")!;
    expect([viewer.open, viewer.querySelectorAll("[data-k-viewer-stage] img").length]).toEqual([true, 2]);
    buttonIn(viewer, "Close").click();
    flushSync();
    expect(viewer.open).toBe(false);
    screen.click("Message the seller");
    expect(openChatWith).toHaveBeenCalledWith(8);
    screen.dispose();
  });

  it("marks an own listing as sold, and takes it back on failure", async () => {
    const screen = await open(listing(3, { isMine: true }), { setSold: async () => { throw new Error("cut off"); } });
    screen.click("Mark as sold");
    expect(buttonIn(screen.container, "Mark as available")).toBeDefined();
    await settle();
    expect(buttonIn(screen.container, "Mark as sold")).toBeDefined();
    screen.dispose();
  });

  it("deletes only after a confirmation", async () => {
    const remove = vi.fn(async () => {});
    const screen = await open(listing(3, { isMine: true }), { remove });
    screen.click("Delete listing");
    expect(remove).not.toHaveBeenCalled();
    const dialog = screen.container.querySelector("dialog[role=alertdialog]")!;
    expect(dialog.textContent).toContain('Delete "Item 3"?');
    buttonIn(dialog, "Delete listing").click();
    await settle();
    expect(remove).toHaveBeenCalledWith(3);
    expect(location.pathname + location.search).toBe("/marketplace?mine=1");
    screen.dispose();
  });

  it("shares the address, or copies it without a share sheet", async () => {
    const { shared } = createFakeShare();
    const clipboard = createFakeClipboard();
    const screen = await open(listing(3));
    const address = `${location.origin}/marketplace/3`;
    screen.click("Share");
    await settle();
    expect([shared, messages.visible]).toEqual([[{ title: "Item 3", url: address }], false]);
    createFakeShare({ supported: false });
    screen.click("Share");
    await settle();
    expect([clipboard.text, messages.current!.text]).toEqual([address, "The address was copied."]);
    clipboard.text = "";
    screen.click("Copy address");
    await settle();
    expect(clipboard.text).toBe(address);
    screen.dispose();
  });
});

describe("new listing", () => {
  const draft: ListingDraft = { title: "Wooden table", price: "250.000", city: "Solo", category: "home", condition: "good", description: "" };

  it("explains what is missing", () => {
    expect(validateListingDraft(draft, 1)).toEqual({});
    expect(validateListingDraft({ ...draft, title: "ab", price: "cheap", category: "", city: " " }, 0))
      .toEqual({ title: "too_short", price: "invalid", category: "required", city: "required", mediaIds: "required" });
    expect(validateListingDraft({ ...draft, price: "" }, 9)).toEqual({ price: "required", mediaIds: "too_long" });
  });

  /** Fills the first two steps, so the third one is open. */
  const openLastStep = async (container: HTMLElement) => {
    const next = async () => { buttonIn(container, "Continue").click(); await settle(); };
    type(container.querySelector("[name=title]")!, "Rattan chair");
    addPhoto(container);
    await settle();
    await next();
    type(container.querySelector("[name=category]")!, "home");
    type(container.querySelector("[name=condition]")!, "good");
    await next();
  };
  const addPhoto = (container: HTMLElement) => {
    container.querySelector<HTMLElement>("[role=group][aria-label=Photos] button")!.click();
    const input = document.querySelector<HTMLInputElement>("body > input[type=file]")!;
    Object.defineProperty(input, "files", { value: [new File(["x"], "chair.png", { type: "image/png" })], configurable: true });
    input.dispatchEvent(new Event("change"));
  };

  it("goes on once a step is complete, and previews what is typed", async () => {
    use({});
    const { container, dispose } = renderSignedIn(() => NewListingPage(), "/marketplace/new");
    const preview = () => container.querySelector("section")!.textContent!.replace(/\s/g, " ");
    buttonIn(container, "Continue").click();
    await settle();
    expect(container.textContent).toContain("Add at least one photo");
    expect([container.querySelectorAll("[aria-invalid=true]").length, (document.activeElement as HTMLInputElement).name]).toEqual([1, "title"]);
    await openLastStep(container);
    expect(container.querySelector("[aria-current=step]")!.textContent).toContain("Price and city");
    expect(preview()).toContain("Rattan chair");
    type(container.querySelector("[name=price]")!, "75000");
    expect(preview()).toContain("Rp 75,000");
    expect(container.querySelector<HTMLInputElement>("[name=price]")!.value).toBe("75,000");
    buttonIn(container, "Free").click();
    flushSync();
    expect(preview()).toContain("Free");
    dispose();
  });

  it("asks before the page is left, until it is saved", async () => {
    const create = vi.fn<ListingRepository["create"]>(async () => ({ outcome: "ok", value: listing(7) }));
    use({ create });
    const screen = renderSignedIn(() => NewListingPage(), "/marketplace/new");
    const question = () => screen.container.querySelector<HTMLElement>("dialog[role=alertdialog][open]");
    const isHeldByBrowser = () => !dispatchEvent(new Event("beforeunload", { cancelable: true }));
    const leave = async () => { screen.router.navigate("/marketplace"); await settle(); };
    expect(isHeldByBrowser()).toBe(false);
    type(screen.container.querySelector("[name=title]")!, "Rattan chair");
    await settle();
    expect(isHeldByBrowser()).toBe(true);
    await leave();
    expect([location.pathname, question()!.textContent!.includes("Discard what you wrote?")]).toEqual(["/marketplace/new", true]);
    buttonIn(question()!, "Keep writing").click();
    await settle();
    expect([location.pathname, question()]).toEqual(["/marketplace/new", null]);
    await leave();
    buttonIn(question()!, "Discard").click();
    await settle();
    expect(location.pathname).toBe("/marketplace");
    screen.dispose();
  });

  it("fills in the nearest city after an explanation, on the device", async () => {
    const permissions = createFakePermissions();
    const location = createFakeLocation({ permissions, place: { latitude: -6.95, longitude: 107.55 } });
    use({});
    const screen = renderSignedIn(() => NewListingPage(), "/marketplace/new");
    await openLastStep(screen.container);
    const city = () => screen.container.querySelector<HTMLInputElement>("[name=city]")!.value;
    const locate = async () => {
      buttonIn(screen.container, "Use my location").click();
      flushSync();
      const question = screen.container.querySelector<HTMLDialogElement>("dialog[role=alertdialog][open]");
      const explanation = question?.textContent;
      if (question) buttonIn(question, "Use my location").click();
      await settle();
      await settle();
      return explanation;
    };
    expect(await locate()).toContain("is not sent anywhere");
    expect([city(), permissions.asked]).toEqual(["Bandung", ["geolocation"]]);
    location.moveTo({ latitude: 51.5, longitude: -0.1 });
    // Allowed already, so there is nothing to explain.
    expect(await locate()).toBeUndefined();
    expect([city(), screen.container.textContent!.includes("No known city is near you")]).toEqual(["Bandung", true]);
    screen.dispose();
  });
});

it("knows the nearest city, and when none is near", () => {
  for (const { name, latitude, longitude } of CITIES) expect(nearestCity({ latitude: latitude + 0.02, longitude })).toBe(name);
  expect(nearestCity({ latitude: 0, longitude: 0 })).toBeNull();
});
