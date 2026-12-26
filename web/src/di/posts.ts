import { createCommentApiRepository } from "../data/posts/comment-api-repository.ts";
import { createPostApiRepository } from "../data/posts/post-api-repository.ts";
import { createStoryApiRepository } from "../data/posts/story-api-repository.ts";
import { FeedViewModel, type FeedExtent } from "../presentation/posts/feed/feed-view-model.ts";
import type { Notify } from "../presentation/posts/store/notices.ts";
import type { PostServices } from "../presentation/posts/store/post-overlays.ts";
import { PostStore } from "../presentation/posts/store/post-store.ts";
import { StoriesViewModel } from "../presentation/posts/stories/stories-view-model.ts";
import { messages } from "../presentation/shell/locals.ts";
import { getString as commonString } from "../resources/common/strings.ts";
import { pageLanguage } from "../resources/locales.ts";
import { getString } from "../resources/posts/strings.ts";
import { http } from "./network.ts";

/** Notices come from work that outlives a screen, so the language is read from the page when they appear. */
const notify: Notify = (notice) => {
  const locale = pageLanguage();
  messages.show(notice === "action_failed" ? commonString(locale, notice) : getString(locale, notice));
};

const posts = createPostApiRepository(http);

export const postServices: PostServices = {
  store: new PostStore(posts, notify),
  posts,
  comments: createCommentApiRepository(http),
  // Reading posts does not need the code that sends files.
  createUploads: async (purpose) => (await import("./uploads.ts")).createMediaUploads(purpose),
  notify,
};

interface HomeState {
  feed: FeedViewModel;
  stories: StoriesViewModel;
}
let home: HomeState | null = null;

/**
 * Lives as long as the tab, so the feed is still there after reading a post. Created on the first visit, once someone is
 * signed in. `resume` is what was on the page before a reload.
 */
export const homeState = (resume: FeedExtent | null = null): HomeState => home ??= {
  feed: new FeedViewModel(postServices.store, (cursor, signal) => posts.feed(cursor, signal), { composer: {}, resume }),
  stories: new StoriesViewModel(createStoryApiRepository(http), notify),
};
