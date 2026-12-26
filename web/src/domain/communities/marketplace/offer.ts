import type { NewOffer, Offer, OfferStatus, Review } from "rukun-contract";
import type { FieldErrors, SaveResult } from "../save-result.ts";
import { parsePrice } from "./listing.ts";

export const OFFER_LIMITS = { note: 500, review: 500 };

/** Something changed in the meantime: sold already, or answered by the other side. */
export class OfferChangedError extends Error {}

export interface OfferRepository {
  /** All of them for the seller, the latest first; for others only their own. */
  ofListing(listingId: number, signal?: AbortSignal): Promise<Offer[]>;
  /** Throws OfferChangedError when the item is sold, or there is an offer already. */
  make(listingId: number, offer: NewOffer): Promise<SaveResult<Offer>>;
  answer(offerId: number, status: Exclude<OfferStatus, "waiting">): Promise<Offer>;
  review(offerId: number, review: Review): Promise<SaveResult<Offer>>;
}

export interface OfferDraft {
  /** As typed; see parsePrice(). */
  price: string;
  note: string;
}
export const validateOffer = ({ price, note }: OfferDraft): FieldErrors => ({
  ...(!price.trim() ? { price: "required" as const } : parsePrice(price) === null && { price: "invalid" as const }),
  ...(note.trim().length > OFFER_LIMITS.note && { note: "too_long" as const }),
});
export const validateReview = ({ stars, text }: Review): FieldErrors => ({
  ...(!stars && { stars: "required" as const }),
  ...(text.trim().length > OFFER_LIMITS.review && { text: "too_long" as const }),
});

/** Nobody can make a second offer while one is open. */
export const isOpen = ({ status }: Offer): boolean => status === "waiting" || status === "accepted";
