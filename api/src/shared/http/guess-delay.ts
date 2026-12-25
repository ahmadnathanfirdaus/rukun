import { TooManyRequests } from "./errors.ts";

const FREE_GUESSES = 5;
const LONGEST_WAIT_MS = 60_000;
const FORGET_AFTER_MS = 60 * 60_000;

/**
 * Makes guessing one person's password slow, no matter from how many addresses: after a few wrong ones, every next guess
 * has to wait twice as long as the one before. Never more than a minute, or strangers could lock people out.
 */
export const createGuessDelay = (now: () => number = Date.now) => {
  const known = new Map<string, { misses: number; last: number }>();
  const waitOf = (misses: number): number => (misses < FREE_GUESSES ? 0 : Math.min(LONGEST_WAIT_MS, 1000 * 2 ** (misses - FREE_GUESSES)));

  return {
    /** Before looking at a password. Counts it as wrong until `forget` is called, so guesses at the same moment count too. */
    guess: (key: string): void => {
      const time = now();
      for (const [k, { last }] of known) if (time - last > FORGET_AFTER_MS) known.delete(k);
      const { misses, last } = known.get(key) ?? { misses: 0, last: 0 };
      const left = last + waitOf(misses) - time;
      if (left > 0) throw new TooManyRequests(Math.ceil(left / 1000));
      known.set(key, { misses: misses + 1, last: time });
    },
    forget: (key: string): void => void known.delete(key),
  };
};
export type GuessDelay = ReturnType<typeof createGuessDelay>;
