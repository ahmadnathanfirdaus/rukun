import { remember, rememberLocale } from "compose-typescript";
import { getString as getCommonString } from "../../resources/common/strings.ts";
import { getString } from "../../resources/communities/strings.ts";
import { messages } from "../shell/locals.ts";

export type Notice =
  | "action_failed" | "listing_deleted" | "listing_now_sold" | "listing_now_available" | "group_only_admin" | "address_copied"
  | "sell_photos_refused" | "listings_deleted" | "listings_now_sold" | "listings_now_available" | "event_was_cancelled"
  | "members_now_admins" | "members_no_admins" | "members_removed" | "members_unchanged" | "report_kept" | "report_removed" | "report_was_closed" | "group_saved"
  | "offer_sent" | "offer_changed" | "review_sent";
/** With `undo` the message has a button that takes the change back. */
export type Notify = (notice: Notice, undo?: () => void) => void;

/** Shows short messages in the language of the page. Safe to call from ViewModels and event handlers. */
export const rememberNotify = (): Notify => {
  const locale = rememberLocale();
  return remember(locale, () => (notice: Notice, undo?: () => void) =>
    messages.show({
      text: notice === "action_failed" ? getCommonString(locale, notice) : getString(locale, notice),
      ...(undo && { action: { label: getString(locale, "undo"), onClick: undo }, dismissLabel: getCommonString(locale, "close") }),
    }));
};
