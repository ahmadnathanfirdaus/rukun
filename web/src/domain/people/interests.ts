import type { Interest } from "rukun-contract";

/** The same as in the backend, in the order in which profiles show them. */
export const INTERESTS = [
  "books", "coffee", "cooking", "farming", "football", "gadgets", "gardening", "hiking",
  "music", "pets", "photography", "sea", "sports", "street_food", "trains", "travel",
] as const satisfies readonly Interest[];
export const MAX_INTERESTS = 8;
