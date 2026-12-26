/** Languages that Rukun speaks. The first one is the default. */
export type Language = "en" | "id";

/** The JSON form of the browser's PushSubscription, and the language of the texts. */
export interface PushSubscriptionInput {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  /** Left out by the service worker, which does not know it. The subscription then keeps the language it had. */
  language?: Language;
}
/** What the service worker receives. */
export interface PushPayload {
  title: string;
  body: string;
  iconUrl: string;
  /** Page inside the app to open, in the language of the texts. */
  href: string;
  /** A newer message with the same tag replaces the older one. */
  tag: string;
  /** Unread notifications and conversations together, for the number on the icon of the installed app. */
  badgeCount: number;
}
