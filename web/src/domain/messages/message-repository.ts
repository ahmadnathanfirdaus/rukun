import type { Conversation, Message, NewMessage, Page, UserSummary } from "rukun-contract";

export interface MessageRepository {
  /** Most recently active first. */
  conversations(cursor: string | null, signal?: AbortSignal): Promise<Page<Conversation>>;
  /** null when it does not exist or the viewer does not take part. */
  conversation(id: number, signal?: AbortSignal): Promise<Conversation | null>;
  /** The chat between the viewer and one person, created when there is none yet. */
  startWith(userId: number): Promise<Conversation>;
  /** A chat of the viewer with several friends. */
  startGroup(userIds: readonly number[], name: string): Promise<Conversation>;
  /** Newest first. */
  messages(conversationId: number, cursor: string | null, signal?: AbortSignal): Promise<Page<Message>>;
  /** Repeating it with the same `clientKey` never makes a second message. */
  send(conversationId: number, message: NewMessage): Promise<Message>;
  markRead(conversationId: number): Promise<void>;
  /** Only for the viewer, and until the next message. */
  setHidden(conversationId: number, isHidden: boolean): Promise<void>;
  /** Friends to chat with, the ones who are online first. */
  contacts(signal?: AbortSignal): Promise<UserSummary[]>;
}
