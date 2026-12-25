import { rememberSaveable, retain, type Saver } from "compose-typescript";
import type { FeedExtent, FeedViewModel } from "./feed-view-model.ts";

/** Knows how much of a feed was there, for when the page is loaded again. */
class FeedPlace {
  vm: FeedViewModel | null = null;
  constructor(readonly saved: FeedExtent | null = null) {}
}
const saver: Saver<FeedPlace, FeedExtent> = {
  // At the top, the newest posts matter more than the same posts.
  save: ({ vm }) => (scrollY > 0 ? vm?.extent : null) ?? undefined,
  restore: (saved) => new FeedPlace(saved),
};

/**
 * The feed of this screen. Coming back to the screen finds the same one, and after a reload the same posts are loaded
 * again, so the list can go back to where the person was reading.
 * `outlivesPage` is for a feed that somebody else keeps and clears.
 */
export const rememberFeed = (create: (saved: FeedExtent | null) => FeedViewModel, { outlivesPage = false } = {}): FeedViewModel => {
  const place = rememberSaveable(() => new FeedPlace(), { saver });
  const vm = retain(() => create(place.saved), { onRelease: (feed) => { if (!outlivesPage) feed.clear(); } });
  place.vm = vm;
  return vm;
};
