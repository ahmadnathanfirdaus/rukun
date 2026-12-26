import type { Conversation, Message } from "rukun-contract";
import type { Alert } from "../notifications/alerts/alert-center.ts";
import { messageText } from "./message-text.ts";

const LONGEST_BODY = 160;

/** How a new message is announced outside of its conversation. */
export const alertOf = (message: Message, conversation: Conversation, locale: string): Omit<Alert, "isOnPage"> => {
  const sender = conversation.others.find((p) => p.id === message.senderId);
  const text = messageText(locale, message).replace(/\s+/g, " ").slice(0, LONGEST_BODY);
  return {
    id: `message-${message.id}`, tag: `conversation-${conversation.id}`, topic: "messages", title: conversation.title,
    body: conversation.isGroup && sender ? `${sender.name}: ${text}` : text,
    iconUrl: sender?.avatarUrl ?? "", href: `/messages/${conversation.id}`, hasSound: true,
  };
};
