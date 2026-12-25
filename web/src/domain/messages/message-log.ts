import type { MediaItem, Message, Page } from "rukun-contract";

export type DeliveryState = "sending" | "sent" | "failed";

/** `id` is null while a file is still being sent, and for pictures that were not uploaded. */
export type ChatMedia = Omit<MediaItem, "id"> & { id: number | null };

/** A message on screen. Unlike Message it can exist before the server knows about it. */
export interface ChatMessage {
  /** Stays the same when a message that was being sent gets its id. */
  key: string;
  id: number | null;
  senderId: number;
  text: string;
  media: ChatMedia | null;
  createdAt: string;
  isRead: boolean;
  state: DeliveryState;
  /** Newest id that existed when this was written, so an older message with the same words is never mistaken for it. */
  after: number;
}

export const newestId = (messages: readonly Message[]): number => messages.reduce((max, m) => Math.max(max, m.id), 0);

/** Where the `count` latest messages of others start. The oldest known one when more are unread than are loaded. */
export const firstUnreadId = (messages: readonly Message[], viewerId: number, count: number): number | null =>
  messages.filter((m) => m.senderId !== viewerId).map((m) => m.id).sort((a, b) => b - a).slice(0, count).at(-1) ?? null;

const mediaOf = ({ media, mediaUrl }: Message): ChatMedia | null =>
  media ?? (mediaUrl ? { id: null, kind: "image", url: mediaUrl, width: 0, height: 0, alt: "" } : null);

export const chatMessageOf = (message: Message, key = `m${message.id}`): ChatMessage => ({
  key, id: message.id, senderId: message.senderId, text: message.text, media: mediaOf(message), createdAt: message.createdAt,
  isRead: message.isRead, state: "sent", after: 0,
});

/** Whether `message` is the server's copy of something that is still marked as being sent. */
export const isEchoOf = (written: ChatMessage, message: Message): boolean =>
  written.senderId === message.senderId && message.id > written.after && written.text === message.text &&
  // Two pictures without words only differ in their file.
  Boolean(written.media) === Boolean(message.media) && (written.media?.id ?? null) === (message.media?.id ?? null);

/** "Read" never goes back to "unread", even when an older answer arrives late. Unchanged messages keep their identity. */
export const refreshed = (known: Message | undefined, fetched: Message): Message => {
  if (!known) return fetched;
  const next = { ...fetched, isRead: fetched.isRead || known.isRead };
  return JSON.stringify(next) === JSON.stringify(known) ? known : next;
};

export interface KnownMessages {
  /** In any order. */
  messages: readonly Message[];
  /** Where the next older page starts. */
  olderCursor: string | null;
  /** Messages after this id may be missing. null while everything is up to date. */
  completeUntil: number | null;
}
/**
 * Adds the newest page to what is on screen, so older pages stay. When more was missed than fits on one page, the older
 * ones are dropped instead of showing a hole.
 */
export const mergeLatest = (page: Page<Message>, { messages, olderCursor, completeUntil }: KnownMessages): Page<Message> => {
  const known = new Map(messages.map((m) => [m.id, m]));
  const latest = page.items.map((m) => refreshed(known.get(m.id), m));
  const oldest = Math.min(...latest.map((m) => m.id));
  const hasHole = page.nextCursor !== null && completeUntil !== null && oldest > completeUntil;
  const onPage = new Set(latest.map((m) => m.id));
  const others = messages.filter((m) => !onPage.has(m.id) && (!hasHole || m.id > completeUntil));
  return {
    items: [...latest, ...others],
    nextCursor: page.nextCursor === null || hasHole ? page.nextCursor : olderCursor,
  };
};
