import { mutableStateOf, type State } from "compose-typescript";
import type { PushSubscriptionState } from "compose-typescript/pwa";
import { isQuietAt, type AlertSettings, type AlertSettingsStorage, type AlertTopic } from "../../../domain/notifications/alert-settings.ts";
import type { TabTurn } from "./tab-turn.ts";

export interface Alert {
  /** The same in every tab. */
  id: string;
  /** A newer alert with the same tag replaces the older one. The same tags as in the push messages of the server. */
  tag: string;
  topic: AlertTopic;
  title: string;
  body: string;
  iconUrl: string;
  /** Page inside the app. */
  href: string;
  hasSound: boolean;
  /** Whether what it is about is on this page right now. */
  isOnPage?: () => boolean;
}
/** The part that needs the browser. */
export interface AlertOutput {
  /** false when the system did not show it. */
  show(alert: Alert): Promise<boolean>;
  playSound(): void;
}
/** Push messages on this device, as far as alerts care about them. */
export type PushLink = Pick<PushSubscriptionState, "isReady" | "isSupported" | "isSubscribed" | "isBusy" | "unsupportedReason" | "error" | "subscribe" | "unsubscribe">;

interface PageAttention {
  isVisible: boolean;
  /** The person is working in this window, and not in another one next to it. */
  hasFocus: boolean;
}
/** The server hears a moment later that a page was hidden, and until then it sends no push messages. */
const PUSH_STARTS_MS = 3000;

/** "23:15", on the clock of this device. */
const clockTime = (): string => {
  const now = new Date();
  return [now.getHours(), now.getMinutes()].map((n) => String(n).padStart(2, "0")).join(":");
};
const readAttention = (): PageAttention => ({ isVisible: document.visibilityState === "visible", hasFocus: document.hasFocus() });

/** Decides how news reaches the person: on the page, as a notification of the system, or with a sound. */
export class AlertCenter {
  private readonly current: { value: AlertSettings };
  private readonly pushLink = mutableStateOf<PushLink | null>(null);
  private output: AlertOutput | null = null;
  private hiddenSince: number | null = null;

  constructor(
    private readonly storage: AlertSettingsStorage, private readonly turn: Pick<TabTurn, "claim" | "decline">,
    private readonly attention: () => PageAttention = readAttention, private readonly clock: () => string = clockTime,
  ) {
    this.current = mutableStateOf(storage.load());
  }

  get settings(): State<AlertSettings> { return this.current; }
  change(change: Partial<AlertSettings>): void {
    this.current.value = { ...this.current.value, ...change };
    this.storage.save(this.current.value);
  }
  /** null until the code for it is there. */
  get push(): State<PushLink | null> { return this.pushLink; }
  connectPush(push: PushLink): () => void {
    this.pushLink.value = push;
    return () => {
      if (this.pushLink.value === push) this.pushLink.value = null;
    };
  }
  /** Call it whenever the page is hidden or shown. */
  visibilityChanged(isVisible: boolean): void {
    this.hiddenSince = isVisible ? null : this.hiddenSince ?? Date.now();
  }
  /** The service worker shows it, in the same words. Twice would be a second sound for one message. */
  private get isLeftToPush(): boolean {
    return this.hiddenSince !== null && Date.now() - this.hiddenSince >= PUSH_STARTS_MS && (this.pushLink.value?.isSubscribed ?? false);
  }
  connect(output: AlertOutput): () => void {
    this.output = output;
    return () => {
      if (this.output === output) this.output = null;
    };
  }

  async announce(alert: Alert): Promise<void> {
    const { mutedTopics, quietHours } = this.current.value;
    if (mutedTopics.includes(alert.topic) || isQuietAt(quietHours, this.clock())) return this.turn.decline(alert.id);
    const { isVisible, hasFocus } = this.attention();
    const isShown = isVisible && (alert.isOnPage?.() ?? false);
    if (isShown || (isVisible && hasFocus)) {
      this.turn.decline(alert.id);
      if (!isShown) this.playSound(alert);
      return;
    }
    // Without taking the turn: a tab that can be seen but is not in use still has to show it, as the server then sends nothing.
    if (!isVisible && this.isLeftToPush) return;
    if (!(await this.turn.claim(alert.id))) return;
    const isAnnounced = this.current.value.hasSystemNotifications && (await this.output?.show(alert)) === true;
    // The system has a sound of its own.
    if (!isAnnounced) this.playSound(alert);
  }
  private playSound(alert: Alert): void {
    if (alert.hasSound && this.current.value.hasSound) this.output?.playSound();
  }
}
