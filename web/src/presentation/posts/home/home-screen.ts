import { DisposableEffect, lazyComposable } from "compose-typescript";
import { rememberPageVisibility } from "compose-typescript/device";
import { stringResource } from "../../../resources/posts/strings.ts";
import { CenterColumn, ThreeColumns } from "../../shared/columns.ts";
import { FeedList } from "../feed/feed-list.ts";
import { FeedPullToRefresh } from "../feed/feed-pull-to-refresh.ts";
import type { FeedViewModel } from "../feed/feed-view-model.ts";
import { WhenSeen } from "../shared/when-seen.ts";
import { rememberPostOverlays, type PostServices } from "../store/post-overlays.ts";
import type { StoriesViewModel } from "../stories/stories-view-model.ts";
import { StorySection } from "../stories/story-section.ts";
import { Shortcuts } from "./shortcuts.ts";
import { HiddenText } from "../../shared/hidden-text.ts";

const GroupShortcuts = lazyComposable(() => import("../../communities/seams.ts").then((m) => m.GroupShortcuts), { error: () => {} });
const UpcomingEvents = lazyComposable(() => import("../../communities/seams.ts").then((m) => m.UpcomingEvents), { error: () => {} });
const ContactList = lazyComposable(() => import("../../messages/seams.ts").then((m) => m.ContactList), { error: () => {} });

const PeopleToKnow = lazyComposable(() => import("../../people/seams.ts").then((m) => m.PeopleToKnow), { error: () => {} });

const LOOK_EVERY_MS = 60_000;

/** `feed` and `stories` outlive this screen, so coming back from a post finds everything where it was. */
export const HomeScreen = (feed: FeedViewModel, stories: StoriesViewModel, services: PostServices) => {
  const overlays = rememberPostOverlays(services);
  const { isVisible } = rememberPageVisibility();
  DisposableEffect(feed, isVisible, () => { if (isVisible) feed.lookForNewer(LOOK_EVERY_MS); });
  const refresh = () => {
    feed.refresh();
    stories.load();
  };
  // Before the columns, because the first one has headings of its own.
  HiddenText(stringResource("home_title"), "h1");
  ThreeColumns(
    () => {
      Shortcuts();
      // The columns are not there on narrow screens, and then their code is not needed either.
      WhenSeen(() => GroupShortcuts());
    },
    () => CenterColumn(() => {
      FeedPullToRefresh(feed.isRefreshing, refresh, () => {
        StorySection(stories, services.createUploads);
        FeedList(feed, overlays, stringResource("home_empty"), () => WhenSeen(() => PeopleToKnow()));
      });
    }),
    () => WhenSeen(() => {
      UpcomingEvents();
      ContactList();
    }),
  );
};
