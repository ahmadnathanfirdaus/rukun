import { stringResource } from "../../../resources/posts/strings.ts";
import { formatCount } from "../../shared/time.ts";

/** "1 comment" and "12 comments". Call it from a composable. */
export const countText = (key: "comment_count" | "share_count" | "reply_show" | "reactors_open", count: number, locale: string): string =>
  count === 1 ? stringResource(`${key}_one`) : stringResource(key, formatCount(count, locale));
