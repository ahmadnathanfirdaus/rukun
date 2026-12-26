import { rememberLocale } from "compose-typescript";
import { type PullToRefreshLabels } from "compose-typescript/ui";
import { stringResource } from "../../resources/people/strings.ts";
import { formatCount } from "../shared/time.ts";

export const rememberMutualText = (count: number): string => {
  const locale = rememberLocale();
  return count === 1 ? stringResource("mutual_one") : stringResource("mutual_many", formatCount(count, locale));
};

export const rememberFriendCountText = (count: number): string => {
  const locale = rememberLocale();
  return count === 1 ? stringResource("friend_count_one") : stringResource("friend_count_many", formatCount(count, locale));
};

export const rememberRefreshLabels = (): PullToRefreshLabels =>
  ({ refresh: stringResource("refresh"), refreshing: stringResource("refreshing"), refreshed: stringResource("refreshed") });
