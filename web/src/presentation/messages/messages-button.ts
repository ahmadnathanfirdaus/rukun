import { DisposableEffect, type Content, type MutableState } from "compose-typescript";
import { stringResource } from "../../resources/header/strings.ts";
import { HeaderPopup } from "../notifications/header-popup.ts";
import type { UnreadCountsStore } from "../notifications/unread-counts-store.ts";
import { Icons } from "../shared/icons.ts";
import type { ChatDockState } from "./chat-dock-state.ts";

export interface MessagesButtonProps {
  counts: UnreadCountsStore;
  dock: ChatDockState;
  isOpen: MutableState<boolean>;
  preload: () => Promise<void>;
}
export const MessagesButton = ({ counts, dock, isOpen, preload }: MessagesButtonProps, content: Content) => {
  const unread = counts.current.value.messages;
  // Any chat that opens takes the place of this menu.
  const request = dock.request.value;
  DisposableEffect(request, () => {
    if (request) isOpen.value = false;
  });
  HeaderPopup({
    icon: Icons.chat, title: stringResource("messages"), isOpen, unread, preload,
    buttonLabel: unread ? stringResource("messages_unread", unread) : stringResource("messages"),
  }, content);
};
