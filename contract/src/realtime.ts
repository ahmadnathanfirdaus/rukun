import type { Message, Notification, UnreadCounts } from "./messages.ts";

/** Sent by the server over /ws. */
export type ServerEvent =
  | { type: "message.new"; message: Message }
  | { type: "message.read"; conversationId: number; readerId: number }
  | { type: "message.typing"; conversationId: number; userId: number }
  | { type: "notification.new"; notification: Notification }
  | { type: "counts"; counts: UnreadCounts }
  | { type: "presence"; userId: number; isOnline: boolean };

/** Sent by the browser over /ws. */
export type ClientEvent =
  | { type: "message.typing"; conversationId: number }
  /**
   * Send it when the page is hidden or shown again, and after every reconnect while hidden.
   * People with a visible tab get no push messages. A new connection counts as visible.
   */
  | { type: "visibility"; isVisible: boolean };
