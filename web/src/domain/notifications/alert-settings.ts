import type { NotificationKind } from "rukun-contract";

/** What news is about. */
export const ALERT_TOPICS = ["messages", "friends", "posts", "communities", "sales"] as const;
export type AlertTopic = (typeof ALERT_TOPICS)[number];
export const topicOf = (kind: NotificationKind): AlertTopic => {
  if (kind.startsWith("friend_") || kind === "birthday") return "friends";
  if (kind.startsWith("offer_")) return "sales";
  return kind.startsWith("event_") || kind === "group_post" ? "communities" : "posts";
};

/** Times of the clock on this device: "22:00". The end can be on the next day. */
export interface QuietHours {
  from: string;
  to: string;
}

/** How this device draws attention to news. Not part of the account: a laptop at work can be quiet while a phone is not. */
export interface AlertSettings {
  /** A short sound for new messages. */
  hasSound: boolean;
  /** Notifications of the system. Only shown when the browser allows them as well. */
  hasSystemNotifications: boolean;
  /** The person has seen the explanation and did not want them now. */
  isIntroDismissed: boolean;
  /** Who wants news on this device while Rukun is closed. Someone else who signs in here is not subscribed without asking. */
  pushUserId: number | null;
  /** Topics that make neither a sound nor a notification. They still show up in the lists. */
  mutedTopics: readonly AlertTopic[];
  /** null when it is never quiet. */
  quietHours: QuietHours | null;
}
export const DEFAULT_ALERT_SETTINGS: AlertSettings = { hasSound: true, hasSystemNotifications: true, isIntroDismissed: false, pushUserId: null, mutedTopics: [], quietHours: null };

/** `clock` is "23:15". From 22:00 to 06:00 goes on through midnight. */
export const isQuietAt = (hours: QuietHours | null, clock: string): boolean => {
  if (!hours || hours.from === hours.to) return false;
  const { from, to } = hours;
  return from < to ? clock >= from && clock < to : clock >= from || clock < to;
};

export interface AlertSettingsStorage {
  load(): AlertSettings;
  save(settings: AlertSettings): void;
}
