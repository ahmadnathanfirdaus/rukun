import { flushSync } from "compose-typescript";
import type { Listing, Offer } from "rukun-contract";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OfferChangedError, isOpen, validateOffer, validateReview, type OfferRepository } from "../src/domain/communities/marketplace/offer.ts";
import { OfferPanel } from "../src/presentation/communities/marketplace/offers/offer-panel.ts";
import { mocked } from "./messages-fakes.ts";
import { renderSignedIn, settle, summary } from "./support.ts";

vi.mock("../src/presentation/messages/seams.ts", () => ({ openChatWith: vi.fn() }));

const listing = (more: Partial<Listing> = {}): Listing => ({
  id: 5, title: "Rattan chair", price: 200_000, city: "Solo", category: "home", coverUrl: "/l.svg", isSold: false, createdAt: "2026-12-01T00:00:00Z", description: "",
  condition: "good", media: [], seller: summary(8), sellerRating: { average: null, count: 0 }, isMine: false, ...more,
});
const offer = (id: number, more: Partial<Offer> = {}): Offer => ({
  id, buyer: summary(id + 10), price: 150_000, note: "", status: "waiting", createdAt: "2026-12-02T00:00:00Z", answeredAt: null, doneAt: null, review: null, ...more,
});
const fake = (offers: Offer[], more: Partial<OfferRepository> = {}) => mocked<OfferRepository>({
  ofListing: async () => offers,
  make: async (_id, { price, note }) => ({ outcome: "ok", value: offer(1, { price, note: note ?? "" }) }),
  answer: async (id, status) => ({ ...offers.find((o) => o.id === id)!, status, answeredAt: "2026-12-03T00:00:00Z" }),
  review: async (id, review) => ({ outcome: "ok", value: offer(id, { status: "done", answeredAt: "2026-12-03T00:00:00Z", doneAt: "2026-12-04T00:00:00Z", review }) }),
  ...more,
});

let screen: ReturnType<typeof renderSignedIn> | null = null;
afterEach(() => screen?.dispose());
const open = async (repository: ReturnType<typeof fake>, of = listing()) => {
  const onSold = vi.fn();
  screen = renderSignedIn(() => OfferPanel({ offers: repository, listing: of, onSold }));
  await settle();
  return { onSold };
};
const text = () => screen!.container.textContent!.replace(/\s/g, " ");
const press = async (label: string) => {
  [...screen!.container.querySelectorAll("button")].find((b) => b.textContent === label)!.click();
  flushSync();
  await settle();
};
const type = (name: string, value: string) => {
  const field = screen!.container.querySelector<HTMLInputElement>(`[name=${name}]`)!;
  field.value = value;
  field.dispatchEvent(new Event("input", { bubbles: true }));
  flushSync();
};
const submit = async (label: string) => {
  screen!.container.querySelector(`form[aria-label="${label}"]`)!.dispatchEvent(new Event("submit", { cancelable: true }));
  await settle();
};

describe("offers", () => {
  it("need a price that can be read, and a review needs stars", () => {
    expect([validateOffer({ price: " ", note: "" }), validateOffer({ price: "cheap", note: "" }), validateOffer({ price: "150.000", note: "" })]).toEqual([{ price: "required" }, { price: "invalid" }, {}]);
    expect([validateReview({ stars: 0, text: "" }), validateReview({ stars: 4, text: "x".repeat(501) })]).toEqual([{ stars: "required" }, { text: "too_long" }]);
    expect([isOpen(offer(1)), isOpen(offer(1, { status: "declined" }))]).toEqual([true, false]);
  });

  it("are made by a buyer, who then follows what becomes of them", async () => {
    const repository = fake([]);
    await open(repository);
    await press("Ajukan tawaran");
    await submit("Ajukan tawaran");
    expect([repository.make.mock.calls.length, text().includes("Wajib diisi.")]).toEqual([0, true]);
    type("price", "150000");
    type("note", "Saturday");
    await submit("Ajukan tawaran");
    expect(repository.make.mock.lastCall).toEqual([5, { price: 150_000, note: "Saturday" }]);
    expect(text()).toContain("Anda menawar Rp 150.000");
    expect(text()).toContain("Menunggu jawaban penjual");
  });

  it("are answered by the seller, who hears when something changed meanwhile", async () => {
    const repository = fake([offer(1), offer(2, { status: "declined" })]);
    const { onSold } = await open(repository, listing({ isMine: true }));
    await press("Terima");
    expect(repository.answer.mock.lastCall).toEqual([1, "accepted"]);
    expect(text()).toContain("Diterima, menunggu serah terima");
    repository.answer.mockRejectedValueOnce(new OfferChangedError());
    await press("Sudah diserahkan");
    expect([onSold.mock.calls.length, repository.ofListing.mock.calls.length]).toEqual([0, 2]);
  });

  it("end with a review of the buyer", async () => {
    const repository = fake([offer(1, { status: "done", answeredAt: "2026-12-03T00:00:00Z", doneAt: "2026-12-04T00:00:00Z" })]);
    await open(repository);
    expect(text()).toContain("Barang sudah berpindah tangan");
    await submit("Nilai penjual");
    expect(repository.review).not.toHaveBeenCalled();
    const stars = screen!.container.querySelectorAll<HTMLInputElement>("input[type=radio]");
    stars[3]!.click();
    flushSync();
    await submit("Nilai penjual");
    expect(repository.review.mock.lastCall).toEqual([1, { stars: 4, text: "" }]);
    expect(screen!.container.querySelector("form[aria-label='Nilai penjual']")).toBeNull();
  });
});
