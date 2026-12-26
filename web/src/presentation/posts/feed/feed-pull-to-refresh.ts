import { Modifier, type Content } from "compose-typescript";
import { PullToRefreshBox } from "compose-typescript/ui";
import { stringResource } from "../../../resources/posts/strings.ts";

/** Pulling down with a finger loads the newest posts. With the keyboard, Tab shows a button that does the same. */
export const FeedPullToRefresh = (isRefreshing: boolean, onRefresh: () => void, content: Content) => {
  PullToRefreshBox({
    isRefreshing, onRefresh, modifier: Modifier.css({ display: "grid", gap: "16px", "grid-template-columns": "minmax(0, 1fr)" }),
    labels: { refresh: stringResource("feed_refresh"), refreshing: stringResource("feed_refreshing"), refreshed: stringResource("feed_refreshed") },
  }, content);
};
