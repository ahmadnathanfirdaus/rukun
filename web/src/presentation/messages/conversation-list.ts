import { DisposableEffect, Element, Modifier, rememberLocale } from "compose-typescript";
import { getString as commonString } from "../../resources/common/strings.ts";
import { getString, stringResource } from "../../resources/messages/strings.ts";
import { SwipeRow } from "../notifications/swipe-row.ts";
import { Icons } from "../shared/icons.ts";
import { PagedItems } from "../shared/paged-items.ts";
import { EmptyState, RowSkeletons } from "../shared/states.ts";
import { messages } from "../shell/locals.ts";
import type { ChatOpener } from "./chat-dock-state.ts";
import { ChatIcons } from "./icons.ts";
import { ConversationButton, ConversationLink } from "./conversation-row.ts";
import type { MessageStore } from "./message-store.ts";

export interface ConversationListProps {
  store: MessageStore;
  /** With it the rows are buttons for a chat window, otherwise links within the messages page. */
  opener?: ChatOpener;
  selectedId?: number;
}
export const ConversationList = ({ store, opener, selectedId }: ConversationListProps) => {
  DisposableEffect(store, () => store.openList());
  PagedItems({
    pager: store.list, label: stringResource("title"),
    loading: () => Element("div", { modifier: Modifier.fillMaxWidth().padding(8) }, () => RowSkeletons(6)),
    empty: () => EmptyState({ title: stringResource("list_empty_title"), body: stringResource("list_empty_body"), icon: "chat" }),
  }, (id) => ConversationItem({ store, id, opener, isSelected: id === selectedId }));
};

const ConversationItem = ({ store, id, opener, isSelected }: { store: MessageStore; id: number; opener?: ChatOpener; isSelected: boolean }) => {
  const conversation = store.conversation(id);
  const locale = rememberLocale();
  if (!conversation) return;
  const failed = () => messages.show(commonString(locale, "action_failed"));
  const hide = async () => {
    const answer = store.hide(id);
    messages.show({
      text: getString(locale, "hidden"),
      action: { label: getString(locale, "undo"), onClick: () => void store.show(id).then((ok) => { if (!ok) failed(); }) },
      dismissLabel: commonString(locale, "close"),
    });
    if (!(await answer)) failed();
  };
  SwipeRow({
    menuLabel: stringResource("row_menu", conversation.title),
    keep: conversation.unreadCount ? { label: stringResource("mark_read"), icon: Icons.check, onClick: () => store.markRead(id) } : undefined,
    remove: { label: stringResource("hide"), icon: ChatIcons.hide, onClick: () => void hide() },
  }, () => {
    if (opener) ConversationButton({ conversation, opener });
    else ConversationLink({ conversation, isSelected });
  });
};
