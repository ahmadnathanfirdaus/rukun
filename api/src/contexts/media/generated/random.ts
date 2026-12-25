/** A small seeded generator, so the same seed always gives the same picture and the same dummy data. */
export interface Random {
  /** From 0 up to, but not including, 1. */
  next: () => number;
  /** Whole number, both ends included. */
  int: (min: number, max: number) => number;
  between: (min: number, max: number) => number;
  chance: (probability: number) => boolean;
  pick: <T>(items: readonly T[]) => T;
  /** Picks from pairs of value and weight. */
  weighted: <T>(items: readonly (readonly [T, number])[]) => T;
  /** A shuffled copy. */
  shuffle: <T>(items: readonly T[]) => T[];
  /** Up to `count` different items. */
  sample: <T>(items: readonly T[], count: number) => T[];
}

const hash = (text: string): number => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
};

/** mulberry32 */
export const createRandom = (seed: string | number): Random => {
  let state = hash(String(seed));
  const next = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (min: number, max: number) => min + Math.floor(next() * (max - min + 1));
  const sample = <T>(items: readonly T[], count: number): T[] => {
    const copy = [...items];
    const size = Math.min(count, copy.length);
    for (let i = 0; i < size; i++) {
      const j = int(i, copy.length - 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    copy.length = size;
    return copy;
  };
  return {
    next, int, sample,
    between: (min, max) => min + next() * (max - min),
    chance: (probability) => next() < probability,
    pick: (items) => items[Math.floor(next() * items.length)],
    weighted: (items) => {
      let left = next() * items.reduce((sum, [, weight]) => sum + weight, 0);
      for (const [value, weight] of items) if ((left -= weight) < 0) return value;
      return items[items.length - 1][0];
    },
    shuffle: (items) => sample(items, items.length),
  };
};
