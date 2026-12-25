import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { createTestApi, type TestApi } from "./support.ts";

let api: TestApi;
beforeEach(() => { api = createTestApi(); });
afterEach(() => api.stop());

const addMedia = (owner_id: number, kind = "image"): number =>
  api.insert("media", { owner_id, kind, url: `/m/${crypto.randomUUID()}.png`, width: 9, height: 9, alt: "Foto", created_at: 1 });
let time = 1000;
const addListing = (seller_id: number, row: Record<string, unknown> = {}): number =>
  api.insert("listings", { seller_id, title: "Sepeda", price: 100, city: "Solo", category: "hobbies", condition: "good", created_at: ++time, ...row });
const input = (mediaIds: unknown) =>
  ({ title: "Meja jati", price: 750_000, city: "Jepara", category: "home", condition: "like_new", description: "Kokoh", mediaIds });

describe("selling", () => {
  test("creates a listing with its pictures in the given order", async () => {
    const me = api.addUser();
    const media = [addMedia(me), addMedia(me)].reverse();
    const { status, body } = await api.call(me, "POST", "/api/listings", input(media));
    expect(status).toBe(201);
    expect(body).toMatchObject({ title: "Meja jati", price: 750_000, category: "home", condition: "like_new", isSold: false, isMine: true, seller: { id: me } });
    expect(body.media.map((m: any) => m.id)).toEqual(media);
    expect(body.coverUrl).toBe(body.media[0].url);
    expect((await api.call(api.addUser(), "GET", `/api/listings/${body.id}`)).body).toMatchObject({ isMine: false });
  });

  test("checks pictures", async () => {
    const [me, other] = [api.addUser(), api.addUser()];
    const code = async (mediaIds: unknown) => (await api.call(me, "POST", "/api/listings", input(mediaIds))).body.fields?.mediaIds;
    expect(await code([])).toBe("required");
    expect(await code(undefined)).toBe("required");
    expect(await code([addMedia(me), addMedia(other)])).toBe("invalid");
    expect(await code([addMedia(me, "video")])).toBe("invalid");
    expect(await code("1")).toBe("invalid");
    expect(await code(Array.from({ length: 9 }, () => addMedia(me)))).toBe("too_long");
    expect(await code(Array.from({ length: 8 }, () => addMedia(me)))).toBeUndefined();
  });

  test("the price is a whole number of rupiah up to 100 billion", async () => {
    const me = api.addUser();
    const media = [addMedia(me)];
    const status = async (price: unknown) => (await api.call(me, "POST", "/api/listings", { ...input(media), price })).status;
    for (const price of [0, 100_000_000_000]) expect(await status(price)).toBe(201);
    for (const price of [-1, 1.5, 100_000_000_001, "5000", null]) expect(await status(price)).toBe(422);
  });

  test("only the seller changes or deletes", async () => {
    const [me, other] = [api.addUser(), api.addUser()];
    const path = `/api/listings/${addListing(me)}`;
    expect((await api.call(other, "PATCH", path, { isSold: true })).status).toBe(403);
    expect((await api.call(other, "DELETE", path)).status).toBe(403);
    expect((await api.call(me, "PATCH", path, { isSold: "ya" })).body.fields).toEqual({ isSold: "invalid" });
    expect((await api.call(me, "PATCH", path, { isSold: true })).body.isSold).toBe(true);
    expect((await api.call(me, "PATCH", path, { isSold: false })).body.isSold).toBe(false);
    expect((await api.call(me, "DELETE", path)).status).toBe(200);
    expect((await api.call(me, "GET", path)).status).toBe(404);
  });
});

describe("several listings at once", () => {
  const path = (...ids: (number | string)[]) => `/api/listings?ids=${ids.join(",")}`;
  const soldOf = async (user: number, id: number) => (await api.call(user, "GET", `/api/listings/${id}`)).body.isSold;

  test("are marked as sold and deleted, and those that are gone already are left out", async () => {
    const me = api.addUser();
    const [a, b, c] = [addListing(me), addListing(me), addListing(me)];
    expect((await api.call(me, "PATCH", path(a, b), { isSold: true })).body).toEqual({ ids: [a, b] });
    expect([await soldOf(me, a), await soldOf(me, b), await soldOf(me, c)]).toEqual([true, true, false]);
    expect((await api.call(me, "DELETE", path(a, 999_999, a))).body).toEqual({ ids: [a] });
    expect((await api.call(me, "DELETE", path(a, b))).body).toEqual({ ids: [b] });
    expect((await api.call(me, "GET", "/api/listings/mine")).body.items.map((l: any) => l.id)).toEqual([c]);
  });

  test("stay as they are when one belongs to somebody else", async () => {
    const [me, other] = [api.addUser(), api.addUser()];
    const [mine, theirs] = [addListing(me), addListing(other)];
    expect((await api.call(me, "PATCH", path(mine, theirs), { isSold: true })).status).toBe(403);
    expect((await api.call(me, "DELETE", path(mine, theirs))).status).toBe(403);
    expect([await soldOf(me, mine), await soldOf(me, theirs)]).toEqual([false, false]);
    expect((await api.call(null, "DELETE", path(mine))).status).toBe(401);
  });

  test("need a short list of ids", async () => {
    const me = api.addUser();
    const code = async (ids: string) => (await api.call(me, "DELETE", `/api/listings?ids=${ids}`)).body.fields?.ids;
    expect([await code(""), await code("1,x"), await code("0"), await code("-1"), await code(Array.from({ length: 101 }, (_, i) => i + 1).join())]).toEqual(["required", "invalid", "invalid", "invalid", "too_long"]);
    expect((await api.call(me, "PATCH", path(addListing(me)), { isSold: "yes" })).body.fields).toEqual({ isSold: "invalid" });
  });

  test("release the pictures that nothing shows anymore", async () => {
    const me = api.addUser();
    const [a, b] = [addListing(me), addListing(me)];
    const [only, shared] = [0, 1].map(() => api.insert("media", { owner_id: me, kind: "image", url: `/media/uploads/${crypto.randomUUID()}.png`, width: 1, height: 1, alt: "", created_at: 1 }));
    for (const [listing_id, position, media_id] of [[a, 0, only], [a, 1, shared], [b, 0, shared]]) api.insert("listing_media", { listing_id, position, media_id });
    await api.call(me, "DELETE", path(a));
    expect(api.db.query("SELECT id FROM media WHERE id IN (?, ?)").values(only, shared)).toEqual([[shared]]);
  });
});

describe("searching", () => {
  const search = async (user: number, query: Record<string, string>) =>
    (await api.call(user, "GET", `/api/listings?${new URLSearchParams(query)}`)).body;
  const ids = (page: any) => page.items.map((l: any) => l.id);

  test("by title, with wildcards taken literally", async () => {
    const me = api.addUser();
    const [half, plain, under] = ["Diskon 50% sepatu", "Diskon 500 sepatu", "kode a_b"].map((title) => addListing(me, { title }));
    addListing(me, { title: "kode axb" });
    expect(ids(await search(me, { query: "50%" }))).toEqual([half]);
    expect(ids(await search(me, { query: "a_b" }))).toEqual([under]);
    expect(ids(await search(me, { query: "SEPATU" }))).toEqual([plain, half]);
    expect(ids(await search(me, { query: "\\" }))).toEqual([]);
  });

  test("by category and price range", async () => {
    const me = api.addUser();
    const [cheap, middle] = [addListing(me, { price: 0 }), addListing(me, { price: 500 })];
    const car = addListing(me, { price: 900, category: "vehicles" });
    expect(ids(await search(me, { category: "vehicles" }))).toEqual([car]);
    expect(ids(await search(me, { minPrice: "500", maxPrice: "900" }))).toEqual([car, middle]);
    expect(ids(await search(me, { maxPrice: "0", category: "" }))).toEqual([cheap]);
    expect((await search(me, { category: "roket" })).fields).toEqual({ category: "invalid" });
    expect((await search(me, { minPrice: "murah" })).fields).toEqual({ minPrice: "invalid" });
  });

  test("by one or more conditions, together with other filters", async () => {
    const me = api.addUser();
    const [fresh, good, almost] = [addListing(me, { condition: "new" }), addListing(me), addListing(me, { condition: "like_new", price: 900 })];
    expect(ids(await search(me, { condition: "new" }))).toEqual([fresh]);
    expect(ids(await search(me, { condition: "like_new,new" }))).toEqual([almost, fresh]);
    expect(ids(await search(me, { condition: "good,like_new", maxPrice: "500" }))).toEqual([good]);
    expect(ids(await search(me, { condition: "" }))).toEqual([almost, good, fresh]);
    expect((await search(me, { condition: "new,broken" })).fields).toEqual({ condition: "invalid" });
  });

  test("hides sold things except in one's own list, page by page", async () => {
    const [me, other] = [api.addUser(), api.addUser()];
    const sold = addListing(me, { is_sold: 1 });
    const mine = addListing(me);
    const theirs = addListing(other, { created_at: time });
    expect(ids(await search(me, {}))).toEqual([theirs, mine]);
    expect(ids(await search(me, { mine: "1" }))).toEqual([mine, sold]);
    const first = await search(me, { limit: "1" });
    const second = await search(me, { limit: "1", cursor: first.nextCursor });
    expect([...ids(first), ...ids(second)]).toEqual([theirs, mine]);
    expect(second.nextCursor).toBeNull();
  });
});

describe("one's own listings", () => {
  const own = (user: number, query: Record<string, string | number> = {}) =>
    api.call(user, "GET", `/api/listings/mine?${new URLSearchParams(Object.entries(query).map(([k, v]): [string, string] => [k, String(v)]))}`);
  const titles = async (user: number, query?: Record<string, string | number>) => (await own(user, query)).body.items.map((l: any) => l.title);

  test("come in numbered pages without repeating any", async () => {
    const [me, other] = [api.addUser(), api.addUser()];
    addListing(other);
    // The same price and moment everywhere, so only the id tells them apart.
    for (let i = 0; i < 7; i++) addListing(me, { title: `Barang ${i}`, created_at: 5 });
    const pages = await Promise.all([1, 2, 3, 4].map((page) => own(me, { page, pageSize: 3, sort: "price" })));
    expect(pages.map((p) => p.body.items.length)).toEqual([3, 3, 1, 0]);
    expect(new Set(pages.flatMap((p) => p.body.items.map((l: any) => l.id))).size).toBe(7);
    expect(pages[2].body).toMatchObject({ page: 3, pageSize: 3, totalItems: 7 });
    expect(pages[3].body.totalItems).toBe(7);
    expect((await own(api.addUser())).body).toEqual({ items: [], page: 1, pageSize: 20, totalItems: 0 });
    expect((await api.call(null, "GET", "/api/listings/mine")).status).toBe(401);
  });

  test("are sorted, searched and filtered", async () => {
    const me = api.addUser();
    addListing(me, { title: "sepeda", price: 300 });
    addListing(me, { title: "Meja 50%", price: 100, is_sold: 1 });
    addListing(me, { title: "Kursi", price: 200 });
    expect(await titles(me)).toEqual(["Kursi", "Meja 50%", "sepeda"]);
    expect(await titles(me, { sort: "created", direction: "asc" })).toEqual(["sepeda", "Meja 50%", "Kursi"]);
    expect(await titles(me, { sort: "price" })).toEqual(["Meja 50%", "Kursi", "sepeda"]);
    expect(await titles(me, { sort: "price", direction: "desc" })).toEqual(["sepeda", "Kursi", "Meja 50%"]);
    expect(await titles(me, { sort: "title" })).toEqual(["Kursi", "Meja 50%", "sepeda"]);
    expect(await titles(me, { status: "sold" })).toEqual(["Meja 50%"]);
    expect(await titles(me, { status: "available", sort: "title", direction: "desc" })).toEqual(["sepeda", "Kursi"]);
    expect(await titles(me, { query: "0%" })).toEqual(["Meja 50%"]);
    expect((await own(me, { query: "e", status: "available" })).body.totalItems).toBe(1);
  });

  test("refuse anything that is not on the list of options", async () => {
    const me = api.addUser();
    for (const [field, value] of [["sort", "price; DROP TABLE listings"], ["direction", "up"], ["status", "x"], ["page", "0"], ["page", "-1"], ["page", "1.5"], ["page", "99999999999"]] as const) {
      expect((await own(me, { [field]: value })).body.fields).toEqual({ [field]: "invalid" });
    }
    expect((await own(me, { pageSize: 5000 })).body.pageSize).toBe(100);
  });
});
