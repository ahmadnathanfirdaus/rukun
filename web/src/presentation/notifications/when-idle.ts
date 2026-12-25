import { DisposableEffect } from "compose-typescript";

/** The page is busy with its own first downloads until then. */
const LATEST_MS = 4000;
/** For Safari, which cannot tell. */
const GUESS_MS = 2000;

/** Runs once the page has come to rest. */
export const WhenIdle = (run: () => void) => {
  DisposableEffect(run, () => {
    if (typeof requestIdleCallback === "undefined") {
      const timer = setTimeout(run, GUESS_MS);
      return () => clearTimeout(timer);
    }
    const id = requestIdleCallback(run, { timeout: LATEST_MS });
    return () => cancelIdleCallback(id);
  });
};
