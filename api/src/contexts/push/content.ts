import type { Language, Notification, NotificationKind, PushPayload } from "rukun-contract";
import { formatText } from "../../shared/format-text.ts";
import type { PushedMessage } from "./repository.ts";
import english from "./values/strings.json";
import indonesian from "./values-id/strings.json";

export const DEFAULT_LANGUAGE: Language = "en";
const TEXTS: Record<Language, typeof english> = { en: english, id: indonesian };
export const isLanguage = (value: unknown): value is Language => typeof value === "string" && Object.hasOwn(TEXTS, value);
/** The address of a page in that language. As on the web, the default language has no prefix. */
const pageIn = (language: Language, href: string): string => (language === DEFAULT_LANGUAGE ? href : `/${language}${href}`);

const TITLE_LENGTH = 80;
const BODY_LENGTH = 160;

/** Without line breaks, and cut between characters instead of inside an emoji. */
const shorten = (text: string, length: number): string => {
  const characters = [...text.replace(/\s+/g, " ").trim()];
  return characters.length > length ? `${characters.slice(0, length - 1).join("").trimEnd()}…` : characters.join("");
};

/** What was sent, for messages without words. */
const describe = ({ kind, fileName }: PushedMessage, { messages }: typeof english): string => {
  switch (kind) {
    case "video": return messages.video;
    case "audio": return messages.audio;
    case "file": return fileName ? formatText(messages.namedFile, fileName) : messages.file;
    default: return messages.image;
  }
};
const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/** Everything but the number on the icon, which is different for every receiver. */
export type PushContent = Omit<PushPayload, "badgeCount">;

export const messagePayload = (message: PushedMessage, language: Language): PushContent => {
  const { conversationId, groupName, isGroup, senderName, senderAvatar, text } = message;
  const description = describe(message, TEXTS[language]);
  const inGroup = text ? `${senderName}: ${text}` : `${senderName} ${description}`;
  return {
    title: shorten((isGroup && groupName) || senderName, TITLE_LENGTH),
    body: shorten(isGroup ? inGroup : text || capitalize(description), BODY_LENGTH),
    iconUrl: senderAvatar,
    href: pageIn(language, `/messages/${conversationId}`),
    tag: `conversation-${conversationId}`,
  };
};

const sentenceFor = (kind: NotificationKind, isLike: boolean, { notifications }: typeof english): string => {
  if (isLike && kind === "post_reaction") return notifications.post_like;
  if (isLike && kind === "comment_reaction") return notifications.comment_like;
  return notifications[kind];
};

export const notificationPayload = ({ kind, actor, otherCount, reaction, excerpt, href }: Notification, language: Language): PushContent => {
  const texts = TEXTS[language];
  const sentence = sentenceFor(kind, reaction === "like", texts);
  const names = kind === "group_post" || kind.startsWith("event_") || kind.startsWith("offer_");
  return {
    title: shorten(otherCount > 0 ? formatText(texts.andOthers[otherCount === 1 ? "one" : "other"], actor.name, otherCount) : actor.name, TITLE_LENGTH),
    body: shorten(!excerpt ? sentence : names ? `${sentence} ${excerpt}` : `${sentence}: “${excerpt}”`, BODY_LENGTH),
    iconUrl: actor.avatarUrl,
    href: pageIn(language, href),
    // The same number of people, one more each time: the newest replaces the older ones.
    tag: `${kind}-${href}`,
  };
};
