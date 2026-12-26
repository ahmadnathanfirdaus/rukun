import type { UserSummary } from "./people.ts";
import type { MediaItem, ReactionKind } from "./posts.ts";

export interface Conversation {
  id: number;
  isGroup: boolean;
  /** Name of the other person, or of the group chat. */
  title: string;
  /** Everyone except the viewer. */
  others: UserSummary[];
  lastMessage: Message | null;
  unreadCount: number;
  /** The viewer took it out of their list. It comes back with the next message. */
  isHidden: boolean;
}
export interface Message {
  id: number;
  conversationId: number;
  senderId: number;
  text: string;
  /** Address of a picture. Other kinds are only in `media`. */
  mediaUrl: string | null;
  /** The picture, video, audio, or file. Missing for pictures that were not uploaded. */
  media?: MediaItem | null;
  createdAt: string;
  /** true when everyone else has read it. */
  isRead: boolean;
}
export interface NewMessage {
  text: string;
  mediaId?: number | null;
  /** Random value made by the sender. Sending the same one again returns the first message instead of a copy. */
  clientKey?: string;
}

/** A chat with one person (`userId`), or a new one with several friends. */
export type NewConversation = { userId: number } | { userIds: number[]; name: string };

export type NotificationKind =
  | "friend_request" | "friend_accepted" | "post_reaction" | "post_comment" | "comment_reply" | "comment_reaction"
  | "post_share" | "group_post" | "event_invite" | "event_cancelled" | "birthday"
  | "offer_received" | "offer_accepted" | "offer_declined" | "offer_done";
export interface Notification {
  id: number;
  kind: NotificationKind;
  actor: UserSummary;
  /** How many other people did the same thing. */
  otherCount: number;
  reaction: ReactionKind | null;
  /** Short quote of the post, comment, group, event, or listing. */
  excerpt: string | null;
  /** Page inside the app, e.g. "/posts/12". */
  href: string;
  createdAt: string;
  isRead: boolean;
}
export interface UnreadCounts {
  notifications: number;
  messages: number;
  friendRequests: number;
}
