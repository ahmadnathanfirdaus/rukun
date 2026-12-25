/** The JSON form of the browser's PushSubscription. */
export interface PushSubscriptionInput {
  endpoint: string;
  keys: { p256dh: string; auth: string };
}
/** What the service worker receives. */
export interface PushPayload {
  title: string;
  body: string;
  iconUrl: string;
  /** Page inside the app to open. */
  href: string;
  /** A newer message with the same tag replaces the older one. */
  tag: string;
  /** Unread notifications and conversations together, for the number on the icon of the installed app. */
  badgeCount: number;
}
