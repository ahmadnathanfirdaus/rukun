import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { createTestApi, type TestApi } from "./support.ts";

let api: TestApi;
beforeAll(() => { api = createTestApi(); });
afterAll(() => api.stop());

const addListing = (seller_id: number, row: Record<string, unknown> = {}): number =>
  api.insert("listings", { seller_id, title: "Bicycle", price: 500_000, city: "Bandung", category: "hobbies", condition: "good", created_at: 1, ...row });
const setUp = () => {
  const [seller, buyer, other] = [api.addUser("Seller"), api.addUser("Buyer"), api.addUser("Other")];
  return { seller, buyer, other, listing: addListing(seller) };
};
const offer = (user: number, listing: number, body: unknown = { price: 450_000 }) => api.call(user, "POST", `/api/listings/${listing}/offers`, body);
const answer = (user: number, id: number, status: string) => api.call(user, "PUT", `/api/offers/${id}/status`, { status });
const list = async (user: number, listing: number) => (await api.call(user, "GET", `/api/listings/${listing}/offers`)).body;

describe("making an offer", () => {
  test("only the buyer and the seller see it", async () => {
    const { seller, buyer, other, listing } = setUp();
    const { status, body } = await offer(buyer, listing, { price: 450_000, note: "Can I come today?" });
    expect(status).toBe(201);
    expect(body).toMatchObject({ buyer: { id: buyer }, price: 450_000, note: "Can I come today?", status: "waiting", answeredAt: null, doneAt: null, review: null });
    expect(await list(seller, listing)).toHaveLength(1);
    expect(await list(buyer, listing)).toHaveLength(1);
    expect(await list(other, listing)).toEqual([]);
    expect((await answer(other, body.id, "accepted")).status).toBe(404);
    expect((await api.call(null, "GET", `/api/listings/${listing}/offers`)).status).toBe(401);
  });

  test("not for one's own item, a sold one, or twice", async () => {
    const { seller, buyer, listing } = setUp();
    expect((await offer(seller, listing)).status).toBe(403);
    expect((await offer(buyer, addListing(seller, { is_sold: 1 }))).body).toEqual({ error: "listing_sold" });
    await offer(buyer, listing);
    expect((await offer(buyer, listing)).body).toEqual({ error: "offer_exists" });
    expect((await offer(buyer, 999_999)).status).toBe(404);
    expect((await offer(buyer, listing, { price: 1.5, note: "x".repeat(501) })).body.fields).toEqual({ price: "invalid", note: "too_long" });
  });
});

describe("answering", () => {
  test("goes from accepted to done, which sells the item and turns the others down", async () => {
    const { seller, buyer, other, listing } = setUp();
    const mine = (await offer(buyer, listing)).body.id;
    const theirs = (await offer(other, listing)).body.id;
    expect((await answer(buyer, mine, "accepted")).status).toBe(409);
    expect((await answer(seller, mine, "done")).status).toBe(409);
    expect((await answer(seller, mine, "accepted")).body.status).toBe("accepted");
    expect((await answer(seller, theirs, "accepted")).body).toEqual({ error: "other_offer_accepted" });
    expect((await answer(seller, mine, "done")).body.status).toBe("done");
    expect((await api.call(buyer, "GET", `/api/listings/${listing}`)).body.isSold).toBeTrue();
    expect((await list(other, listing))[0].status).toBe("declined");
    expect((await answer(buyer, mine, "withdrawn")).body.error).toBe("offer_changed");
    expect((await answer(seller, mine, "nonsense")).status).toBe(422);
  });

  test("the buyer can take it back and offer again", async () => {
    const { seller, buyer, listing } = setUp();
    const first = (await offer(buyer, listing)).body.id;
    await answer(seller, first, "accepted");
    expect((await answer(buyer, first, "withdrawn")).body.status).toBe("withdrawn");
    expect((await offer(buyer, listing)).status).toBe(201);
    expect(await list(seller, listing)).toHaveLength(2);
  });

  test("everybody involved hears about it", async () => {
    const { seller, buyer, listing } = setUp();
    const kinds = async (user: number) => (await api.call(user, "GET", "/api/notifications")).body.items.map((n: any) => [n.kind, n.excerpt, n.href]);
    const { id } = (await offer(buyer, listing)).body;
    expect(await kinds(seller)).toEqual([["offer_received", "Bicycle", `/marketplace/${listing}`]]);
    await answer(seller, id, "accepted");
    await answer(seller, id, "done");
    expect((await kinds(buyer)).map(([kind]: string[]) => kind).sort()).toEqual(["offer_accepted", "offer_done"]);
    await api.call(seller, "DELETE", `/api/listings/${listing}`);
    expect(await kinds(buyer)).toEqual([]);
  });
});

describe("reviews", () => {
  test("come from the buyer after the sale, and count for the seller", async () => {
    const { seller, buyer, listing } = setUp();
    const { id } = (await offer(buyer, listing)).body;
    const review = (user: number, body: unknown) => api.call(user, "PUT", `/api/offers/${id}/review`, body);
    expect((await review(buyer, { stars: 5 })).body).toEqual({ error: "offer_not_done" });
    await answer(seller, id, "accepted");
    await answer(seller, id, "done");
    expect((await review(seller, { stars: 5 })).status).toBe(403);
    for (const stars of [0, 6, 4.5, "5"]) expect((await review(buyer, { stars })).status).toBe(422);
    expect((await review(buyer, { stars: 2, text: "Hm" })).body.review).toEqual({ stars: 2, text: "Hm" });
    expect((await review(buyer, { stars: 4 })).body.review).toEqual({ stars: 4, text: "" });

    const second = addListing(seller);
    expect((await api.call(buyer, "GET", `/api/listings/${second}`)).body.sellerRating).toEqual({ average: 4, count: 1 });
    // The rating outlives the listing.
    await api.call(seller, "DELETE", `/api/listings/${listing}`);
    expect((await api.call(buyer, "GET", `/api/listings/${second}`)).body.sellerRating).toEqual({ average: 4, count: 1 });
    expect((await api.call(buyer, "GET", `/api/listings/${addListing(buyer)}`)).body.sellerRating).toEqual({ average: null, count: 0 });
  });
});
