import { Alignment, Arrangement, Column, DisposableEffect, Element, Modifier, Row, remember, rememberElementRef, type ModifierChain } from "compose-typescript";
import { BadgedBox, Colors, Text } from "compose-typescript/ui";
import { stringResource } from "../../resources/messages/strings.ts";
import { UnreadCount } from "../notifications/unread-marks.ts";
import { RoundButton } from "../shared/buttons.ts";
import { Icons } from "../shared/icons.ts";
import { Type } from "../theme/theme.ts";
import type { ChatDockState, OpenChat } from "./chat-dock-state.ts";
import { ConversationAvatar } from "./conversation-avatar.ts";
import { ConversationTitle } from "./conversation-title.ts";
import { dockFrame, windowFrame } from "./dock-frame.ts";
import type { MessageStore } from "./message-store.ts";
import { ThreadView } from "./thread-view.ts";

const small = Modifier.background("transparent").color(Colors.primary);

export interface ChatWindowProps {
  store: MessageStore;
  dock: ChatDockState;
  chat: OpenChat;
  modifier: ModifierChain;
}
export const ChatWindow = (p: ChatWindowProps) => {
  if (p.chat.isMinimized) MinimizedChat(p);
  else ExpandedChat(p);
};

const ExpandedChat = ({ store, dock, chat, modifier }: ChatWindowProps) => {
  const id = chat.conversationId;
  const conversation = store.conversation(id);
  const ref = rememberElementRef();
  const opener = remember(() => ({ element: null as Element | null }));

  Column({
    as: "section",
    modifier: windowFrame.then(modifier)
      .semantics(stringResource("with", conversation?.title ?? "")).attr("data-k-motion", "enter").ref(ref)
      .on("keydown", (e: KeyboardEvent) => {
        // Escape in an open picture or video only closes that.
        const isInDialog = (e.target as Element).closest("dialog") !== null;
        if (e.key === "Escape" && !e.defaultPrevented && !isInDialog) dock.close(id);
      }),
  }, () => {
    Row({
      modifier: Modifier.fillMaxWidth().height(52).padding({ horizontal: 8 }).css({ "border-bottom": `1px solid ${Colors.outline}`, "flex-shrink": "0" }),
      verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(4),
    }, () => {
      ConversationTitle(conversation, 34);
      RoundButton({ label: stringResource("minimize"), icon: Icons.chevronDown, size: 32, modifier: small, onClick: () => dock.minimize(id) });
      RoundButton({ label: stringResource("close_chat"), icon: Icons.close, size: 32, modifier: small, onClick: () => dock.close(id) });
    });
    ThreadView({ store, conversationId: id, focusRequest: chat.focusRequest });
  });

  // Whoever closes the window from the keyboard continues where the chat was opened.
  DisposableEffect(true, () => {
    const box = ref.current!;
    if (!box.contains(document.activeElement)) opener.element = document.activeElement;
    return () => {
      const { element } = opener;
      if (box.contains(document.activeElement) && element instanceof HTMLElement && element.isConnected) element.focus({ preventScroll: true });
    };
  });
};

/** Only the name, with the number of messages that came in since. */
const MinimizedChat = ({ store, dock, chat, modifier }: ChatWindowProps) => {
  const id = chat.conversationId;
  const conversation = store.conversation(id);
  const title = conversation?.title ?? "";
  Row({
    as: "section", modifier: dockFrame.then(modifier).position("relative").width(220).height(48).padding({ horizontal: 8 })
      .semantics(stringResource("with", title)),
    verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(4),
  }, () => {
    Element("button", {
      modifier: Modifier.weight(1).fillMaxHeight().css({ display: "flex", "align-items": "center", gap: "8px", border: "0", background: "none", cursor: "pointer", "text-align": "start" }),
      attrs: { type: "button", "aria-expanded": "false", "aria-label": stringResource("expand", title) }, on: { click: () => dock.show(id) },
    }, () => {
      if (conversation) BadgedBox({ badge: () => UnreadCount(conversation.unreadCount) }, () => ConversationAvatar(conversation, 32));
      Text(title, { style: Type.strong, maxLines: 1 });
    });
    RoundButton({ label: stringResource("close_chat"), icon: Icons.close, size: 32, modifier: small, onClick: () => dock.close(id) });
  });
};
