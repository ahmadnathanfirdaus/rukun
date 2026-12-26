import type { Database } from "bun:sqlite";
import type { OfferStatus } from "rukun-contract";
import type { Random } from "../src/contexts/media/generated/random.ts";
import { DAY, HOUR } from "./clock.ts";
import { inserter } from "./insert.ts";
import { DEMO_ID, type Person } from "./people.ts";
import { OFFER_NOTES, REVIEW_TEXTS } from "./text/offers.ts";

export interface SeededOffer {
  listingId: number;
  sellerId: number;
  buyerId: number;
  status: OfferStatus;
  createdAt: number;
  answeredAt: number | null;
  doneAt: number | null;
}
interface Listing {
  id: number;
  sellerId: number;
  price: number;
  isSold: number;
  createdAt: number;
}

/** What the demo user offered others, one listing each. */
const DEMO_BOUGHT: readonly OfferStatus[] = ["waiting", "accepted", "done", "done", "declined"];
const HAGGLING_STEP = 5_000;

/** Offers from buyers, and what they said about the seller afterwards. */
export const seedOffers = (db: Database, random: Random, now: number, people: Person[]): SeededOffer[] => {
  const insert = inserter(db, "offers", ["id", "listing_id", "buyer_id", "price", "note", "status", "created_at", "answered_at", "done_at"]);
  const review = inserter(db, "seller_reviews", ["offer_id", "seller_id", "buyer_id", "stars", "text", "created_at"]);
  const markSold = db.prepare("UPDATE listings SET is_sold = 1 WHERE id = ?");
  const listings = db.query<Listing, []>("SELECT id, seller_id AS sellerId, price, is_sold AS isSold, created_at AS createdAt FROM listings ORDER BY id").all();
  const offers: SeededOffer[] = [];

  const offer = (listing: Listing, buyer: Person, status: OfferStatus, isReviewed: boolean): void => {
    /** A moment within `span` after another one, but not in the future. */
    const after = (time: number, span: number) => Math.floor(time + random.next() * Math.min(span, now - time));
    const createdAt = after(listing.createdAt, 9 * DAY);
    const answeredAt = status === "waiting" ? null : after(createdAt, 2 * DAY);
    const doneAt = status === "done" ? after(answeredAt!, 4 * DAY) : null;
    const price = Math.max(0, Math.round((listing.price * random.between(0.78, 1)) / HAGGLING_STEP) * HAGGLING_STEP);
    const id = offers.length + 1;
    insert(id, listing.id, buyer.id, price, random.chance(0.7) ? random.pick(OFFER_NOTES) : "", status, createdAt, answeredAt, doneAt);
    offers.push({ listingId: listing.id, sellerId: listing.sellerId, buyerId: buyer.id, status, createdAt, answeredAt, doneAt });
    if (status === "done") {
      markSold.run(listing.id);
      if (isReviewed) {
        const stars = random.weighted([[5, 56], [4, 28], [3, 10], [2, 4], [1, 2]]);
        review(id, listing.sellerId, buyer.id, stars, random.chance(0.75) ? random.pick(REVIEW_TEXTS[stars as keyof typeof REVIEW_TEXTS]) : "", Math.min(now, doneAt! + HOUR));
      }
    }
  };
  const buyersFor = (listing: Listing, count: number) => random.sample(people.filter((p) => p.id !== listing.sellerId && p.id !== DEMO_ID), count);

  const [own, others] = [listings.filter((l) => l.sellerId === DEMO_ID), listings.filter((l) => l.sellerId !== DEMO_ID)];
  own.forEach((listing, i) => {
    // One is sold, one has an accepted offer, and the others wait for an answer.
    const statuses: OfferStatus[] = i === 0 ? ["declined", "done"] : i === 1 ? ["accepted", "waiting", "declined"] : i === 2 ? ["waiting", "waiting", "waiting"] : i === 3 ? ["waiting"] : [];
    buyersFor(listing, statuses.length).forEach((buyer, n) => offer(listing, buyer, statuses[n], true));
  });
  for (const listing of others.filter((l) => l.isSold)) {
    const [buyer, late] = buyersFor(listing, 2);
    offer(listing, buyer, "done", random.chance(0.8));
    if (random.chance(0.4)) offer(listing, late, "declined", false);
  }
  const available = others.filter((l) => !l.isSold && l.price > 0);
  const forDemo = random.sample(available, DEMO_BOUGHT.length);
  DEMO_BOUGHT.forEach((status, i) => offer(forDemo[i], people[DEMO_ID - 1], status, i === 3));
  for (const listing of available) {
    if (forDemo.includes(listing) || !random.chance(0.25)) continue;
    for (const buyer of buyersFor(listing, random.int(1, 3))) offer(listing, buyer, "waiting", false);
  }
  return offers;
};
