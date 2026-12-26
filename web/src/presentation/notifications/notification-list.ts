import { DisposableEffect, Element, Modifier, rememberLocale, type MutableState } from "compose-typescript";
import { Text } from "compose-typescript/ui";
import type { Notification } from "rukun-contract";
import { splitByAge } from "../../domain/notifications/notification-list.ts";
import { getString as commonString } from "../../resources/common/strings.ts";
import { getString, stringResource } from "../../resources/notifications/strings.ts";
import { PagedItems } from "../shared/paged-items.ts";
import { Icons } from "../shared/icons.ts";
import { EmptyState, RowSkeletons } from "../shared/states.ts";
import { messages } from "../shell/locals.ts";
import { Type } from "../theme/theme.ts";
import { NotificationRow } from "./notification-row.ts";
import type { NotificationStore } from "./notification-store.ts";
import { SwipeRow } from "./swipe-row.ts";

interface ListProps {
  store: NotificationStore;
  /** Set inside the header menu. */
  popup?: MutableState<boolean>;
}
/** Notifications with a heading above the new and the older ones, used by the menu and the page. */
export const NotificationList = ({ store, popup }: ListProps) => {
  DisposableEffect(store, () => store.open());
  const { fresh, earlier } = splitByAge([...store.list.items], Date.now());
  const [firstFresh, firstEarlier] = [fresh[0]?.id, earlier[0]?.id];
  PagedItems({
    pager: store.list, label: stringResource("title"), gap: 2,
    loading: () => Element("div", { modifier: Modifier.fillMaxWidth().padding(8) }, () => RowSkeletons(6)),
    empty: () => EmptyState({ title: stringResource("empty_title"), body: stringResource("empty_body"), icon: "bell" }),
  }, (notification) => {
    if (notification.id === firstFresh) Heading(stringResource("fresh"), popup ? "h3" : "h2");
    if (notification.id === firstEarlier) Heading(stringResource("earlier"), popup ? "h3" : "h2");
    DismissibleRow({ notification, store, popup });
  });
};

const DismissibleRow = ({ notification, store, popup }: ListProps & { notification: Notification }) => {
  const locale = rememberLocale();
  const failed = () => messages.show(commonString(locale, "action_failed"));
  const dismiss = async () => {
    const answer = store.dismiss(notification);
    messages.show({
      text: getString(locale, "dismissed"),
      action: { label: getString(locale, "undo"), onClick: () => void store.restore(notification).then((ok) => { if (!ok) failed(); }) },
      dismissLabel: commonString(locale, "close"),
    });
    if (!(await answer)) failed();
  };
  SwipeRow({
    menuLabel: stringResource("row_menu"),
    keep: notification.isRead ? undefined : { label: stringResource("mark_read"), icon: Icons.check, onClick: () => store.read(notification) },
    remove: { label: stringResource("dismiss"), icon: Icons.trash, onClick: () => void dismiss() },
  }, () => NotificationRow({ notification, store, popup }));
};

const Heading = (title: string, as: "h2" | "h3") => {
  Text(title, { as, style: Type.title, modifier: Modifier.css({ display: "block" }).padding({ horizontal: 8, top: 8, bottom: 4 }) });
};
