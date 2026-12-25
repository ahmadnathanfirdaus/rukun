import type { Random } from "../src/contexts/media/generated/random.ts";

/** Around 1 for most, a few times larger for some: the shape of popularity. */
export const popularity = (random: Random, spread: number): number =>
  Math.exp(spread * Math.sqrt(-2 * Math.log(1 - random.next())) * Math.cos(2 * Math.PI * random.next()));

/** Divides `total` in proportion to the weights without going over any cap. */
export const divide = (total: number, weights: readonly number[], caps: readonly number[]): number[] => {
  const shares = (scale: number) => weights.map((w, i) => Math.min(caps[i], Math.floor(w * scale)));
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
  if (sum([...caps]) < total) throw new Error("The limits are too small for the requested amount");
  let [low, high] = [0, 1];
  while (sum(shares(high)) < total) high *= 2;
  for (let i = 0; i < 40; i++) {
    const middle = (low + high) / 2;
    if (sum(shares(middle)) < total) low = middle;
    else high = middle;
  }
  const result = shares(low);
  let left = total - sum(result);
  for (let i = 0; left > 0; i = (i + 1) % result.length) {
    if (result[i] >= caps[i] || weights[i] === 0) continue;
    result[i]++;
    left--;
  }
  return result;
};

/** Picks an index in proportion to fixed weights, quickly enough for thousands of draws. */
export const weightedIndex = (random: Random, weights: readonly number[]): (() => number) => {
  const sums: number[] = [];
  let total = 0;
  for (const w of weights) sums.push((total += w));
  return () => {
    const target = random.next() * total;
    let [low, high] = [0, sums.length - 1];
    while (low < high) {
      const middle = (low + high) >> 1;
      if (sums[middle] > target) high = middle;
      else low = middle + 1;
    }
    return low;
  };
};
