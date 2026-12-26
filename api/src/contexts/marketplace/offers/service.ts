import type { Database } from "bun:sqlite";
import type { Offer, OfferStatus } from "rukun-contract";
import type { AppEvents } from "../../../shared/app-events.ts";
import { Conflict, Forbidden, NotFound } from "../../../shared/http/errors.ts";
import { loadPeople } from "../../../shared/people.ts";
import { createReader } from "../../../shared/validation.ts";
import type { ListingRepository } from "../repository.ts";
import { readPrice } from "../read-price.ts";
import type { OfferRepository, OfferRow } from "./repository.ts";

type Answer = Exclude<OfferStatus, "waiting">;
const ANSWERS: readonly Answer[] = ["accepted", "declined", "withdrawn", "done"];
/** What each side may turn an offer into, from what it is now. */
const SELLER_MAY: Partial<Record<OfferStatus, readonly Answer[]>> = { waiting: ["accepted", "declined"], accepted: ["declined", "done"] };
const BUYER_MAY: Partial<Record<OfferStatus, readonly Answer[]>> = { waiting: ["withdrawn"], accepted: ["withdrawn"] };

interface Dependencies {
  db: Database;
  listings: ListingRepository;
  offers: OfferRepository;
  events: AppEvents;
  now: () => number;
}

export const createOfferService = ({ db, listings, offers, events, now }: Dependencies) => {
  const toOffers = (rows: OfferRow[]): Offer[] => {
    const people = loadPeople(db, rows.map((r) => r.buyerId));
    const iso = (time: number | null) => (time === null ? null : new Date(time).toISOString());
    return rows.map((r) => ({
      id: r.id, buyer: people.get(r.buyerId)!, price: r.price, note: r.note, status: r.status,
      createdAt: iso(r.createdAt)!, answeredAt: iso(r.answeredAt), doneAt: iso(r.doneAt),
      review: r.stars === null ? null : { stars: r.stars, text: r.reviewText ?? "" },
    }));
  };
  const requireListing = (id: number) => listings.find(id) ?? raise(new NotFound());
  /** Offers of other people look like missing ones. */
  const requireOffer = (viewerId: number, id: number): OfferRow => {
    const offer = offers.find(id);
    if (!offer || (offer.buyerId !== viewerId && offer.sellerId !== viewerId)) throw new NotFound();
    return offer;
  };
  const readOne = (id: number): Offer => toOffers([offers.find(id)!])[0];

  return {
    ofListing: (viewerId: number, listingId: number): Offer[] => {
      const { sellerId } = requireListing(listingId);
      return toOffers(offers.ofListing(listingId, sellerId === viewerId ? null : viewerId));
    },
    make: (viewerId: number, listingId: number, body: Record<string, unknown>): Offer => {
      const listing = requireListing(listingId);
      if (listing.sellerId === viewerId) throw new Forbidden();
      const input = createReader(body);
      const price = readPrice(input);
      const note = input.text("note", { max: 500, optional: true });
      input.done();
      if (listing.isSold) throw new Conflict({ error: "listing_sold" });
      if (offers.hasOpen(listingId, viewerId)) throw new Conflict({ error: "offer_exists" });
      const id = offers.add({ listingId, buyerId: viewerId, price, note, now: now() });
      events.emit({ type: "offer.made", actorId: viewerId, userId: listing.sellerId, listingId });
      return readOne(id);
    },
    /** Asking for what it already is changes nothing. */
    answer: (viewerId: number, id: number, body: Record<string, unknown>): Offer => {
      const offer = requireOffer(viewerId, id);
      const input = createReader(body);
      const status = input.oneOf("status", ANSWERS);
      input.done();
      if (offer.status === status) return readOne(id);
      const { listingId, buyerId, sellerId } = offer;
      const mayBecome = viewerId === sellerId ? SELLER_MAY : BUYER_MAY;
      if (!mayBecome[offer.status]?.includes(status)) throw new Conflict({ error: "offer_changed", offer: readOne(id) });
      if (status === "accepted" && offers.hasAccepted(listingId)) throw new Conflict({ error: "other_offer_accepted" });

      if (status === "done") {
        const others = offers.waiting(listingId);
        offers.finish(id, listingId, now());
        for (const other of others) {
          offers.answer(other.id, "declined", now());
          events.emit({ type: "offer.answered", actorId: sellerId, userId: other.buyerId, listingId, status: "declined" });
        }
      } else offers.answer(id, status, now());
      if (status !== "withdrawn") events.emit({ type: "offer.answered", actorId: sellerId, userId: buyerId, listingId, status });
      return readOne(id);
    },
    /** Once the buyer has the item. Writing it again replaces the first one. */
    review: (viewerId: number, id: number, body: Record<string, unknown>): Offer => {
      const offer = requireOffer(viewerId, id);
      if (offer.buyerId !== viewerId) throw new Forbidden();
      const input = createReader(body);
      const stars = body.stars;
      if (stars == null) input.fail("stars", "required");
      else if (!Number.isInteger(stars) || (stars as number) < 1 || (stars as number) > 5) input.fail("stars", "invalid");
      const text = input.text("text", { max: 500, optional: true });
      input.done();
      if (offer.status !== "done") throw new Conflict({ error: "offer_not_done" });
      offers.review({ offerId: id, sellerId: offer.sellerId, buyerId: viewerId, stars: stars as number, text, now: now() });
      return readOne(id);
    },
  };
};
export type OfferService = ReturnType<typeof createOfferService>;

const raise = (error: Error): never => {
  throw error;
};
