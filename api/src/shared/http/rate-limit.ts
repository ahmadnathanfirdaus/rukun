import { TooManyRequests } from "./errors.ts";

/** Sliding window per key, kept in memory. Enough for a single server. */
export const createRateLimit = ({ limit, windowMillis, now = Date.now }: { limit: number; windowMillis: number; now?: () => number }) => {
  const hits = new Map<string, number[]>();

  return (key: string): void => {
    const time = now();
    for (const [k, times] of hits) {
      const recent = times.filter((t) => time - t < windowMillis);
      if (recent.length) hits.set(k, recent);
      else hits.delete(k);
    }
    const recent = hits.get(key) ?? [];
    if (recent.length >= limit) throw new TooManyRequests(Math.ceil((recent[0] + windowMillis - time) / 1000));
    hits.set(key, [...recent, time]);
  };
};
