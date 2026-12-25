import type { PagingSource } from "compose-typescript";
import type { Post } from "rukun-contract";
import { postServices } from "../../di/posts.ts";
import { FeedList } from "./feed/feed-list.ts";
import { FeedViewModel } from "./feed/feed-view-model.ts";
import { rememberFeed } from "./feed/remember-feed.ts";
import { rememberPostOverlays } from "./store/post-overlays.ts";

export interface PostFeedProps {
  source: PagingSource<Post>;
  /** Shows "What's on your mind" on top. New posts appear at the start of the list. */
  composer?: { groupSlug?: string };
  emptyTitle: string;
}
/**
 * Endless list of posts with everything that belongs to them. Owned by the posts feature.
 * The source is read once; wrap the call in key() when it should start over, e.g. for another person or search.
 */
export const PostFeed = (p: PostFeedProps) => {
  const vm = rememberFeed((resume) => new FeedViewModel(postServices.store, p.source, { composer: p.composer, resume }));
  const overlays = rememberPostOverlays(postServices);
  FeedList(vm, overlays, p.emptyTitle);
};
