import type { Conversation, Message } from "rukun-contract";

/**
 * Whether a first page that was fetched again reaches the chats that were already listed: one of them has not changed,
 * so everything after it is still in its place. Otherwise there may be others in between.
 */
export const reachesKnown = (page: Conversation[], known: ReadonlyMap<number, Conversation>): boolean =>
  page.some((c) => c.lastMessage !== null && known.get(c.id)?.lastMessage?.id === c.lastMessage.id);

/** Applies one new message. Safe to repeat: the same message is only counted once. */
export const withMessage = (conversation: Conversation, message: Message, viewerId: number): Conversation => {
  if (conversation.lastMessage && conversation.lastMessage.id >= message.id) return conversation;
  // Whoever answers has read what came before.
  const unreadCount = message.senderId === viewerId ? 0 : conversation.unreadCount + 1;
  return { ...conversation, lastMessage: message, unreadCount, isHidden: false };
};

/** Combines an answer of the server with what arrived live while waiting for it. */
export const reconcile = (known: Conversation, fetched: Conversation): Conversation => {
  const isAhead = (known.lastMessage?.id ?? 0) > (fetched.lastMessage?.id ?? 0);
  const next = isAhead ? { ...fetched, lastMessage: known.lastMessage, unreadCount: known.unreadCount, isHidden: known.isHidden } : fetched;
  return JSON.stringify(next) === JSON.stringify(known) ? known : next;
};
