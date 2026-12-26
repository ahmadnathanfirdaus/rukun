import { Text } from "compose-typescript/ui";
import { stringResource } from "../../../resources/posts/strings.ts";
import { Type } from "../../theme/theme.ts";
import { rememberPostOverlays, type PostServices } from "../store/post-overlays.ts";
import { FeedList } from "./feed-list.ts";
import { FeedViewModel } from "./feed-view-model.ts";
import { FeedPullToRefresh } from "./feed-pull-to-refresh.ts";
import { rememberFeed } from "./remember-feed.ts";

export const SavedScreen = (services: PostServices) => {
  const vm = rememberFeed((resume) => new FeedViewModel(services.store, (cursor, signal) => services.posts.saved(cursor, signal), { savedOnly: true, resume }));
  const overlays = rememberPostOverlays(services);
  FeedPullToRefresh(vm.isRefreshing, () => vm.refresh(), () => {
    Text(stringResource("saved_title"), { as: "h1", style: Type.page });
    FeedList(vm, overlays, stringResource("saved_empty"));
  });
};
