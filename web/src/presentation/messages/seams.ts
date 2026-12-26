import { OnVisible, lazyComposable, mutableStateOf, remember } from "compose-typescript";
import { chatDock } from "../../di/chat-dock.ts";
import { unreadCounts } from "../../di/notifications.ts";
import { PanelPlaceholder } from "../notifications/header-popup.ts";
import { PartFailed } from "../notifications/part-failed.ts";
import { ChatArea } from "./chat-area.ts";
import { WindowFailed, WindowPlaceholder } from "./dock-frame.ts";
import { MessagesButton } from "./messages-button.ts";

/** What the shell and other features use from messages. Owned by the messages feature. Each part is downloaded when it is used. */

const Panel = lazyComposable(() => import("./parts/panel.ts"), { placeholder: PanelPlaceholder, error: PartFailed });
const Windows = lazyComposable(() => import("./parts/chat-windows.ts"), { placeholder: WindowPlaceholder, error: WindowFailed });
const Contacts = lazyComposable(() => import("./parts/contacts.ts"), { placeholder: PanelPlaceholder, error: PartFailed });

const isMenuOpen = mutableStateOf(false);

/** Header button with the unread count and a list of recent conversations. */
export const MessagesMenu = () => {
  MessagesButton({ counts: unreadCounts, dock: chatDock, isOpen: isMenuOpen, preload: Panel.preload }, () => Panel({ popup: isMenuOpen }));
};
/** Small chat windows at the bottom right. */
export const ChatDock = () => {
  ChatArea(chatDock, () => Windows());
};
/** Online friends in the right column of the home page. Narrow screens hide that column, and then nothing is downloaded. */
export const ContactList = () => {
  const isSeen = remember(() => mutableStateOf(false));
  if (isSeen.value) return Contacts();
  PanelPlaceholder();
  OnVisible({ watch: true }, () => { isSeen.value = true; });
};
/** Opens a chat window with one person, or the full page on phones. `text` waits in the field, unless something was written there already. */
export const openChatWith = (userId: number, text?: string): void => void chatDock.openWith(userId, text);
