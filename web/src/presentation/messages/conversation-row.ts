import { Arrangement, Column, Element, Link, Modifier, Row, remember, rememberLocale } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import type { Conversation } from "rukun-contract";
import { stringResource } from "../../resources/messages/strings.ts";
import { popupRow } from "../notifications/header-popup.ts";
import { HiddenText } from "../shared/hidden-text.ts";
import { UnreadDot } from "../notifications/unread-marks.ts";
import { whenNear } from "../notifications/when-near.ts";
import { rememberTimeAgo } from "../shared/time.ts";
import { rememberMe } from "../shell/locals.ts";
import { Tones, Type } from "../theme/theme.ts";
import type { ChatOpener } from "./chat-dock-state.ts";
import { ConversationAvatar } from "./conversation-avatar.ts";
import { messageText } from "./message-text.ts";

const look = popupRow.position("relative").fillMaxWidth().padding(8).borderRadius(8).color(Colors.onSurface)
  .css({ display: "flex", "align-items": "center", gap: "12px", "text-align": "start", "text-decoration": "none", border: "0", cursor: "pointer" })
  .focus((m) => m.css({ "outline-offset": "-2px" }));
const plain = look.background("transparent").hover((m) => m.background(Tones.hover));
const selected = look.background(Tones.primarySoft);

/** Row of the header menu: opens a chat window. */
export const ConversationButton = ({ conversation, opener }: { conversation: Conversation; opener: ChatOpener }) => {
  const near = remember(opener, () => plain.then(whenNear(opener.prepare)));
  Element("button", { modifier: near, attrs: { type: "button" }, on: { click: () => opener.open(conversation.id) } }, () => ConversationSummary(conversation));
};
/** Row of the messages page: opens the conversation next to the list. */
export const ConversationLink = ({ conversation, isSelected }: { conversation: Conversation; isSelected: boolean }) => {
  Link({ href: `/messages/${conversation.id}`, modifier: isSelected ? selected : plain }, () => ConversationSummary(conversation));
};

const rememberPreview = (conversation: Conversation, viewerId: number): string => {
  const message = conversation.lastMessage;
  if (!message) return "";
  const text = messageText(rememberLocale(), message);
  if (message.senderId === viewerId) return stringResource("preview_mine", text);
  const sender = conversation.isGroup && conversation.others.find((p) => p.id === message.senderId);
  return sender ? stringResource("preview_other", sender.name, text) : text;
};

const ConversationSummary = (conversation: Conversation) => {
  const me = rememberMe();
  const locale = rememberLocale();
  const { lastMessage, unreadCount } = conversation;
  const weight = unreadCount ? 600 : 400;
  const color = unreadCount ? Colors.onSurface : Colors.muted;

  ConversationAvatar(conversation, 56);
  Column({ as: "span", modifier: Modifier.weight(1), verticalArrangement: Arrangement.spacedBy(2) }, () => {
    Text(conversation.title, { style: Type.body, fontWeight: unreadCount ? 700 : 500, maxLines: 1 });
    Row({ as: "span", modifier: Modifier.fillMaxWidth(), horizontalArrangement: Arrangement.spacedBy(4) }, () => {
      Text(rememberPreview(conversation, me.id), { style: Type.small, fontWeight: weight, color, maxLines: 1 });
      if (lastMessage) {
        Text(`· ${rememberTimeAgo(lastMessage.createdAt, locale)}`, { style: Type.small, color: Colors.muted, modifier: Modifier.css({ "flex-shrink": "0" }) });
      }
    });
  });
  if (unreadCount) {
    HiddenText(stringResource("unread", unreadCount));
    UnreadDot();
  }
};
