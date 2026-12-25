/** Prices the slider stops at. Even steps would leave everything below a car in the first millimeter. */
export const PRICE_STOPS = [
  0, 50_000, 100_000, 250_000, 500_000, 1_000_000, 2_500_000, 5_000_000, 10_000_000, 25_000_000, 50_000_000, 100_000_000, 250_000_000, 500_000_000, 1_000_000_000,
] as const;
/** One step past the last price: no upper limit. */
export const NO_LIMIT = PRICE_STOPS.length;

export interface PriceRange {
  minPrice: number | null;
  maxPrice: number | null;
}
/** Positions on the slider, from 0 to NO_LIMIT. */
export interface StopRange {
  start: number;
  end: number;
}

const stopBelow = (price: number): number => PRICE_STOPS.findLastIndex((stop) => stop <= price);

/** Prices between two stops show up at the lower one. The ends stay apart, so both can still be grabbed. */
export const toStops = ({ minPrice, maxPrice }: PriceRange): StopRange => {
  const start = minPrice === null ? 0 : stopBelow(minPrice);
  const end = maxPrice === null ? NO_LIMIT : stopBelow(maxPrice);
  return { start, end: Math.max(end, start + 1) };
};

/** Only the end that moved gets a new price, so an exact amount typed for the other one stays. */
export const withStops = (prices: PriceRange, next: StopRange): PriceRange => {
  const before = toStops(prices);
  return {
    minPrice: next.start === before.start ? prices.minPrice : next.start === 0 ? null : PRICE_STOPS[next.start],
    maxPrice: next.end === before.end ? prices.maxPrice : next.end === NO_LIMIT ? null : PRICE_STOPS[next.end],
  };
};
