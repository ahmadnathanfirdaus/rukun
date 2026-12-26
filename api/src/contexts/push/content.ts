import type { Notification, NotificationKind, PushPayload } from "rukun-contract";
import { formatText } from "../../shared/format-text.ts";
import type { PushedMessage } from "./repository.ts";
import strings from "./strings.json";

const TITLE_LENGTH = 80;
const BODY_LENGTH = 160;

/** Without line breaks, and cut between characters instead of inside an emoji. */
const shorten = (text: string, length: number): string => {
  const characters = [...text.replace(/\s+/g, " ").trim()];
  return characters.length > length ? `${characters.slice(0, length - 1).join("").trimEnd()}…` : characters.join("");
};

/** What was sent, for messages without words. */
const describe = ({ kind, fileName }: PushedMessage): string => {
  switch (kind) {
    case "video": return strings.messages.video;
    case "audio": return strings.messages.audio;
    case "file": return fileName ? formatText(strings.messages.namedFile, fileName) : strings.messages.file;
    default: return strings.messages.image;
  }
};
const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/** Everything but the number on the icon, which is different for every receiver. */
export type PushContent = Omit<PushPayload, "badgeCount">;

export const messagePayload = (message: PushedMessage): PushContent => {
  const { conversationId, groupName, isGroup, senderName, senderAvatar, text } = message;
  const inGroup = text ? `${senderName}: ${text}` : `${senderName} ${describe(message)}`;
  return {
    title: shorten((isGroup && groupName) || senderName, TITLE_LENGTH),
    body: shorten(isGroup ? inGroup : text || capitalize(describe(message)), BODY_LENGTH),
    iconUrl: senderAvatar,
    href: `/messages/${conversationId}`,
    tag: `conversation-${conversationId}`,
  };
};

const sentenceFor = (kind: NotificationKind, isLike: boolean): string => {
  if (isLike && kind === "post_reaction") return strings.notifications.post_like;
  if (isLike && kind === "comment_reaction") return strings.notifications.comment_like;
  return strings.notifications[kind];
};

export const notificationPayload = ({ kind, actor, otherCount, reaction, excerpt, href }: Notification): PushContent => {
  const sentence = sentenceFor(kind, reaction === "like");
  const names = kind === "group_post" || kind.startsWith("event_") || kind.startsWith("offer_");
  return {
    title: shorten(otherCount > 0 ? formatText(strings.andOthers, actor.name, otherCount) : actor.name, TITLE_LENGTH),
    body: shorten(!excerpt ? sentence : names ? `${sentence} ${excerpt}` : `${sentence}: “${excerpt}”`, BODY_LENGTH),
    iconUrl: actor.avatarUrl,
    href,
    // The same number of people, one more each time: the newest replaces the older ones.
    tag: `${kind}-${href}`,
  };
};
