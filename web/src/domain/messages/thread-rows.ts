import type { ChatMessage } from "./message-log.ts";

const MINUTE = 60_000;
const SAME_GROUP = 5 * MINUTE;
const NEW_SECTION = 60 * MINUTE;

export type Receipt = "sending" | "failed" | "sent" | "read";
export interface ThreadRow {
  message: ChatMessage;
  isMine: boolean;
  /** Neighbors of the same sender within a few minutes form one group. */
  isFirst: boolean;
  isLast: boolean;
  /** What the line above the message tells: "day" on a new date, "time" after a long pause. */
  section: "day" | "time" | null;
  receipt: Receipt | null;
}

const isSameDay = (a: string, b: string) => new Date(a).toDateString() === new Date(b).toDateString();

const sectionBetween = (previous: ChatMessage | undefined, message: ChatMessage): ThreadRow["section"] => {
  if (!previous || !isSameDay(previous.createdAt, message.createdAt)) return "day";
  return Date.parse(message.createdAt) - Date.parse(previous.createdAt) > NEW_SECTION ? "time" : null;
};
const isSameGroup = (a: ChatMessage | undefined, b: ChatMessage | undefined) =>
  a !== undefined && b !== undefined && a.senderId === b.senderId && sectionBetween(a, b) === null &&
  Date.parse(b.createdAt) - Date.parse(a.createdAt) <= SAME_GROUP;

/** Turns messages into what one line of the conversation has to show. */
export const buildRows = (log: readonly ChatMessage[], viewerId: number): ThreadRow[] => {
  const lastReply = log.findLastIndex((m) => m.senderId !== viewerId);
  const lastRead = log.findLastIndex((m) => m.senderId === viewerId && m.isRead);
  const lastSent = log.findLastIndex((m) => m.senderId === viewerId && m.state === "sent");

  // An answer already shows that everything above it was seen, so only the messages after it need a mark.
  const receiptOf = (m: ChatMessage, i: number): Receipt | null => {
    if (m.senderId !== viewerId) return null;
    if (m.state !== "sent") return m.state;
    if (i < lastReply) return null;
    if (i === lastRead) return "read";
    return i === lastSent ? "sent" : null;
  };
  return log.map((message, i) => ({
    message,
    isMine: message.senderId === viewerId,
    isFirst: !isSameGroup(log[i - 1], message),
    isLast: !isSameGroup(message, log[i + 1]),
    section: sectionBetween(log[i - 1], message),
    receipt: receiptOf(message, i),
  }));
};
