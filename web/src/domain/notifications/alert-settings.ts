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
}
export const DEFAULT_ALERT_SETTINGS: AlertSettings = { hasSound: true, hasSystemNotifications: true, isIntroDismissed: false, pushUserId: null };

export interface AlertSettingsStorage {
  load(): AlertSettings;
  save(settings: AlertSettings): void;
}
