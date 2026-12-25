import type { ThreadRow } from "./thread-rows.ts";

/** One line of the conversation. The key of a line that belongs to a message goes with that message. */
export type LogItem =
  | { type: "message"; key: string; row: ThreadRow }
  | { type: "section"; key: string; at: string; withDay: boolean }
  /** Name above the first message of a group. */
  | { type: "sender"; key: string; senderId: number }
  | { type: "unread"; key: string };

export interface LogOptions {
  isGroup: boolean;
  /** Id of the first message that was new when the conversation was opened. */
  unreadFrom: number | null;
}
/**
 * What the conversation shows, oldest first. Dates and names are lines of their own instead of parts of a message: when
 * an older page changes them, the messages keep their height, and nothing moves under the reader.
 */
export const toLogItems = (rows: readonly ThreadRow[], { isGroup, unreadFrom }: LogOptions): LogItem[] => {
  const firstUnread = unreadFrom === null ? -1 : rows.findIndex(({ message }) => message.id !== null && message.id >= unreadFrom);
  return rows.flatMap((row, i): LogItem[] => {
    const { message, section, isFirst, isMine } = row;
    return [
      ...(section ? [{ type: "section" as const, key: `section:${message.key}`, at: message.createdAt, withDay: section === "day" }] : []),
      ...(i === firstUnread ? [{ type: "unread" as const, key: "unread" }] : []),
      ...(isGroup && isFirst && !isMine ? [{ type: "sender" as const, key: `sender:${message.key}`, senderId: message.senderId }] : []),
      { type: "message", key: message.key, row },
    ];
  });
};
