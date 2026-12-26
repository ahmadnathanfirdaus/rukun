import type { Database } from "bun:sqlite";
import type { OfferStatus, Review, SellerRating } from "rukun-contract";

export interface OfferRow {
  id: number;
  listingId: number;
  sellerId: number;
  buyerId: number;
  price: number;
  note: string;
  status: OfferStatus;
  createdAt: number;
  answeredAt: number | null;
  doneAt: number | null;
  stars: number | null;
  reviewText: string | null;
}

const OFFER = `
  SELECT o.id, o.listing_id AS listingId, l.seller_id AS sellerId, o.buyer_id AS buyerId, o.price, o.note, o.status,
    o.created_at AS createdAt, o.answered_at AS answeredAt, o.done_at AS doneAt, r.stars, r.text AS reviewText
  FROM offers o JOIN listings l ON l.id = o.listing_id LEFT JOIN seller_reviews r ON r.offer_id = o.id`;

export const createOfferRepository = (db: Database) => ({
  find: (id: number): OfferRow | null => db.query<OfferRow, [number]>(`${OFFER} WHERE o.id = ?`).get(id),
  /** Everything about one listing for its seller, or only what one buyer offered. The newest first. */
  ofListing: (listingId: number, buyerId: number | null): OfferRow[] =>
    db.query<OfferRow, { listingId: number; buyerId: number | null }>(`
      ${OFFER} WHERE o.listing_id = $listingId AND ($buyerId IS NULL OR o.buyer_id = $buyerId) ORDER BY o.created_at DESC, o.id DESC LIMIT 100
    `).all({ listingId, buyerId }),
  hasOpen: (listingId: number, buyerId: number): boolean =>
    db.query("SELECT 1 FROM offers WHERE listing_id = ? AND buyer_id = ? AND status IN ('waiting', 'accepted')").get(listingId, buyerId) !== null,
  hasAccepted: (listingId: number): boolean =>
    db.query("SELECT 1 FROM offers WHERE listing_id = ? AND status = 'accepted'").get(listingId) !== null,
  waiting: (listingId: number): OfferRow[] => db.query<OfferRow, [number]>(`${OFFER} WHERE o.listing_id = ? AND o.status = 'waiting'`).all(listingId),

  add: (o: { listingId: number; buyerId: number; price: number; note: string; now: number }): number =>
    db.query<{ id: number }, Record<string, string | number>>(`
      INSERT INTO offers (listing_id, buyer_id, price, note, created_at) VALUES ($listingId, $buyerId, $price, $note, $now) RETURNING id
    `).get({ ...o })!.id,
  answer: (id: number, status: "accepted" | "declined" | "withdrawn", now: number): void => {
    db.query("UPDATE offers SET status = ?, answered_at = ? WHERE id = ?").run(status, now, id);
  },
  /** The item changed hands, so it is sold as well. */
  finish: db.transaction((id: number, listingId: number, now: number): void => {
    db.query("UPDATE offers SET status = 'done', done_at = ? WHERE id = ?").run(now, id);
    db.query("UPDATE listings SET is_sold = 1 WHERE id = ?").run(listingId);
  }),

  review: (r: Review & { offerId: number; sellerId: number; buyerId: number; now: number }): void => {
    db.query(`
      INSERT INTO seller_reviews (offer_id, seller_id, buyer_id, stars, text, created_at) VALUES ($offerId, $sellerId, $buyerId, $stars, $text, $now)
      ON CONFLICT (offer_id) DO UPDATE SET stars = excluded.stars, text = excluded.text
    `).run({ ...r });
  },
  ratingOf: (sellerId: number): SellerRating =>
    db.query<SellerRating, [number]>("SELECT round(avg(stars), 1) AS average, count(*) AS count FROM seller_reviews WHERE seller_id = ?").get(sellerId)!,
});
export type OfferRepository = ReturnType<typeof createOfferRepository>;
