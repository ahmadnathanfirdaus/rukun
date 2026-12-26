import { flushSync } from "compose-typescript";
import { createHttpClient } from "compose-typescript/network";
import type { Listing, ListingSummary } from "rukun-contract";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createListingApiRepository } from "../src/data/communities/marketplace/listing-api-repository.ts";
import type { ListingRepository } from "../src/domain/communities/marketplace/listing.ts";
import type { OwnListingsQuery } from "../src/domain/communities/marketplace/own-listings.ts";
import MarketplacePage from "../src/presentation/pages/marketplace/index.ts";
import { messages } from "../src/presentation/shell/locals.ts";
import { buttonIn, loadParts, renderSignedIn, settle, type } from "./communities-support.ts";

const { repository } = vi.hoisted(() => ({ repository: {} as Record<string, unknown> }));
vi.mock("../src/di/communities.ts", () => ({ groups: {}, events: {}, listings: repository }));
const { saveFile } = vi.hoisted(() => ({ saveFile: vi.fn<(file: Blob, name: string) => void>() }));
vi.mock("../src/di/downloads.ts", () => ({ saveFile }));

const item = (id: number, more: Partial<ListingSummary> = {}): ListingSummary => ({
  id, title: `Item ${id}`, price: id * 1000, city: "Bandung", category: "home", coverUrl: "/l.svg", isSold: false, createdAt: "2026-02-03T04:00:00Z", ...more,
});

/** A small server: filters, counts, and pages like the real one. Sorting is only recorded. */
const serve = (all: ListingSummary[], fake: Partial<ListingRepository> = {}) => {
  let stock = all;
  const own = vi.fn(async ({ page, pageSize, status, query }: OwnListingsQuery) => {
    const found = stock.filter((l) => (status === "all" || l.isSold === (status === "sold")) && l.title.includes(query));
    return { items: found.slice((page - 1) * pageSize, page * pageSize), page, pageSize, totalItems: found.length };
  });
  for (const name of Object.keys(repository)) delete repository[name];
  Object.assign(repository, {
    own,
    setSold: async (id: number, isSold: boolean) => {
      stock = stock.map((l) => (l.id === id ? { ...l, isSold } : l));
      return stock.find((l) => l.id === id) as Listing;
    },
    setAllSold: vi.fn(async (ids: readonly number[], isSold: boolean) => { stock = stock.map((l) => (ids.includes(l.id) ? { ...l, isSold } : l)); }),
    removeAll: vi.fn(async (ids: readonly number[]) => { stock = stock.filter((l) => !ids.includes(l.id)); }),
    ...fake,
  });
  return own;
};
const open = async (url = "/marketplace?mine=1") => {
  const screen = renderSignedIn(() => MarketplacePage(), url);
  await settle();
  await settle();
  const { container } = screen;
  const click = async (label: string, within: ParentNode = container) => {
    buttonIn(within, label).click();
    await settle();
    await settle();
  };
  const names = () => [...container.querySelectorAll("a[href^='/marketplace/']")].map((a) => a.textContent).filter((text) => text!.startsWith("Item"));
  return { ...screen, click, names, text: () => container.textContent! };
};
const choose = (container: ParentNode, label: string) => {
  container.querySelector<HTMLInputElement>(`input[aria-label="${label}"]`)!.click();
  flushSync();
};

beforeAll(loadParts);
beforeEach(() => { messages.dismiss(); saveFile.mockClear(); localStorage.clear(); });
afterEach(() => { vi.restoreAllMocks(); });

describe("table of own listings", () => {
  const many = Array.from({ length: 23 }, (_, i) => item(i + 1));

  it("reads page, order, and filters from the address", async () => {
    const own = serve(many);
    const { names, container, dispose } = await open("/marketplace?mine=1&page=2&size=25&sort=-price&status=available&query=Item");
    expect(own.mock.calls[0][0]).toEqual({ page: 2, pageSize: 25, sort: "price", descending: true, status: "available", query: "Item" });
    // The page is past the end, so it goes to the last one there is.
    await settle();
    await settle();
    expect(new URLSearchParams(location.search).get("page")).toBeNull();
    expect(names().length).toBe(23);
    expect(container.querySelector("caption")!.textContent).toBe("Your listings");
    dispose();
  });

  it("sorts with the headers, and says how", async () => {
    const own = serve(many);
    const { container, click, text, dispose } = await open();
    const sorts = () => [...container.querySelectorAll("th[scope=col]")].slice(1).map((th) => th.getAttribute("aria-sort"));
    expect(sorts()).toEqual(["none", "none", null, "descending", null, null]);
    await click("Price");
    expect(own.mock.lastCall![0]).toMatchObject({ sort: "price", descending: false, page: 1 });
    expect([location.search, sorts()[1]]).toEqual(["?mine=1&sort=price", "ascending"]);
    expect(text()).toContain("Order: cheapest first");
    await click("Price");
    expect([location.search, sorts()[1]]).toEqual(["?mine=1&sort=-price", "descending"]);
    await click("Listed");
    expect(location.search).toBe("?mine=1");
    dispose();
  });

  it("changes pages with links that keep the filters", async () => {
    serve(many);
    const { container, names, dispose } = await open("/marketplace?mine=1&query=Item");
    expect(names().length).toBe(10);
    container.querySelector<HTMLAnchorElement>("a[aria-label='Page 3']")!.click();
    await settle();
    await settle();
    expect([location.search, names()]).toEqual(["?mine=1&query=Item&page=3", ["Item 21", "Item 22", "Item 23"]]);
    dispose();
  });

  it("searches after typing stops, filters by status, and clears both", async () => {
    const own = serve(many);
    const { container, click, names, text, dispose } = await open("/marketplace?mine=1&page=2");
    type(container.querySelector("input[type=search]")!, "Item 2");
    await settle(450);
    await settle();
    expect(location.search).toBe("?mine=1&query=Item+2");
    expect(names().length).toBe(5);
    await click("Sold");
    expect([location.search, own.mock.lastCall![0].status]).toEqual(["?mine=1&query=Item+2&status=sold", "sold"]);
    expect(text()).toContain("Nothing matches");
    await click("Clear all filters");
    expect([location.search, container.querySelector<HTMLInputElement>("input[type=search]")!.value]).toEqual(["?mine=1", ""]);
    dispose();
  });

  it("marks as sold at once, with a way back", async () => {
    serve([item(1), item(2)]);
    const { click, container, names, dispose } = await open("/marketplace?mine=1&status=available");
    await click("Mark Item 1 as sold");
    expect([names(), messages.current.value!.text]).toEqual([["Item 2"], "Marked as sold."]);
    messages.current.value!.action!.onClick();
    await settle();
    await settle();
    expect(names()).toEqual(["Item 1", "Item 2"]);
    expect(buttonIn(container, "Mark Item 1 as sold")).toBeDefined();
    dispose();
  });

  it("takes the mark back when the server fails", async () => {
    serve([item(1)], { setSold: async () => { throw new Error("cut off"); } });
    const { container, dispose } = await open();
    buttonIn(container, "Mark Item 1 as sold").click();
    flushSync();
    expect(buttonIn(container, "Mark Item 1 as available")).toBeDefined();
    await settle();
    expect(buttonIn(container, "Mark Item 1 as sold")).toBeDefined();
    expect(messages.current.value!.text).toContain("That did not work");
    dispose();
  });

  it("deletes after a question, and leaves an empty last page", async () => {
    serve(many.slice(0, 11));
    const { container, click, names, dispose } = await open("/marketplace?mine=1&page=2");
    await click("Delete Item 11");
    const dialog = container.querySelector("dialog[open]")!;
    expect(dialog.textContent).toContain('Delete "Item 11"?');
    await click("Delete listing", dialog);
    await settle();
    expect([location.search, names().length, messages.current.value!.text]).toEqual(["?mine=1", 10, "The listing was deleted."]);
    dispose();
  });

  it("offers a retry when loading fails, and selling when there is nothing", async () => {
    const own = serve([]);
    own.mockRejectedValueOnce(new Error("cut off"));
    const { click, text, dispose } = await open();
    expect(text()).toContain("This did not load");
    await click("Try again");
    expect(text()).toContain("You are not selling anything yet");
    dispose();
  });

  it("offers the order as a choice too, for cards without headers", async () => {
    const own = serve(many);
    const { container, dispose } = await open();
    const select = container.querySelector<HTMLSelectElement>("[data-k-dt-card-only] select")!;
    expect([...select.options].map((o) => o.text)).toContain("name, A to Z");
    type(select, "title");
    await settle();
    await settle();
    expect(own.mock.lastCall![0]).toMatchObject({ sort: "title", descending: false });
    dispose();
  });
});

describe("several own listings at once", () => {
  const many = Array.from({ length: 13 }, (_, i) => item(i + 1, { isSold: i === 1 }));

  it("are marked as sold across pages, with a way back for those that were not", async () => {
    serve(many);
    const { container, click, dispose } = await open();
    choose(container, "Select Item 1");
    choose(container, "Select Item 2");
    container.querySelector<HTMLAnchorElement>("a[aria-label='Page 2']")!.click();
    await settle();
    await settle();
    choose(container, "Select Item 12");
    expect(container.textContent).toContain("3 selected");
    await click("Mark as sold");
    expect(repository.setAllSold).toHaveBeenCalledWith([1, 12], true);
    // The bar about the selection may take a moment to leave.
    await vi.waitFor(() => expect(container.textContent).not.toMatch(/\d selected/));
    messages.current.value!.action!.onClick();
    await settle();
    expect(repository.setAllSold).toHaveBeenLastCalledWith([1, 12], false);
    dispose();
  });

  it("are deleted after one question, also those on pages that were never loaded", async () => {
    serve(many);
    const { container, click, names, dispose } = await open("/marketplace?mine=1&status=available");
    choose(container, "Select Item 1");
    await click("Select all 12");
    await click("Delete");
    const dialog = container.querySelector("dialog[open]")!;
    expect(dialog.textContent).toContain("Delete 12 listings?");
    expect(repository.removeAll).not.toHaveBeenCalled();
    await click("Delete", dialog);
    expect((repository.removeAll as ReturnType<typeof vi.fn>).mock.calls[0][0]).toEqual(many.filter((l) => !l.isSold).map((l) => l.id));
    await settle();
    expect([names(), container.querySelector("dialog[open]")]).toEqual([[], null]);
    dispose();
  });

  it("stay chosen when the server fails, and are forgotten with another filter", async () => {
    serve(many, { removeAll: async () => { throw new Error("cut off"); } });
    const { container, click, dispose } = await open();
    choose(container, "Select Item 1");
    choose(container, "Select Item 3");
    await click("Delete");
    await click("Delete", container.querySelector("dialog[open]")!);
    expect([messages.current.value!.text.includes("That did not work"), container.textContent!.includes("2 selected")]).toEqual([true, true]);
    await click("Cancel", container.querySelector("dialog[open]")!);
    await click("Sold");
    // The bar about the selection may take a moment to leave.
    await vi.waitFor(() => expect(container.textContent).not.toMatch(/\d selected/));
    dispose();
  });

  it("go into one file from every page, without the hidden columns", async () => {
    const own = serve([...many, ...Array.from({ length: 100 }, (_, i) => item(100 + i, { title: `More ${i}` }))]);
    const { container, click, dispose } = await open("/marketplace?mine=1&sort=price");
    await click("View");
    [...container.querySelectorAll("label")].find((l) => l.textContent === "City")!.querySelector("input")!.click();
    await settle();
    expect(container.querySelectorAll("th[scope=col]").length).toBe(6);
    await click("Download CSV");
    await settle();
    expect(own.mock.calls.slice(-2).map(([q]) => [q.page, q.pageSize, q.sort])).toEqual([[1, 100, "price"], [2, 100, "price"]]);
    const [file, name] = saveFile.mock.lastCall!;
    const lines = (await file.text()).trim().split("\r\n");
    expect([name, lines.length, lines[0].replace("\ufeff", ""), lines[2]]).toEqual(["my-listings.csv", 114, "Item,Price,Status,Listed", "Item 2,2000,Sold,2026-02-03"]);
    dispose();
  });
});

it("asks the server for a numbered page", async () => {
  const fetch = vi.fn(async (_url: string) => Response.json({ items: [], page: 1, pageSize: 10, totalItems: 0 }));
  const listings = createListingApiRepository(createHttpClient({ baseUrl: "", fetch }));
  await listings.own({ page: 1, pageSize: 10, sort: "price", descending: false, query: "", status: "sold" });
  expect(fetch.mock.calls[0][0]).toBe("/api/listings/mine?page=1&pageSize=10&sort=price&status=sold&direction=asc");
});

it("sends long lists of ids in parts", async () => {
  const fetch = vi.fn(async (_url: string, _init: RequestInit) => Response.json({ ids: [] }));
  const listings = createListingApiRepository(createHttpClient({ baseUrl: "", fetch }));
  await listings.removeAll(Array.from({ length: 101 }, (_, i) => i + 1));
  await listings.setAllSold([4, 5], true);
  expect(fetch.mock.calls.map(([url, init]) => `${init.method} ${decodeURIComponent(url).slice(0, 25)}`)).toEqual([
    "DELETE /api/listings?ids=1,2,3,4", "DELETE /api/listings?ids=101", "PATCH /api/listings?ids=4,5",
  ]);
});
