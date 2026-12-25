import type { Notification, Page, UnreadCounts } from "rukun-contract";

export interface NotificationRepository {
  latest(cursor: string | null, signal?: AbortSignal): Promise<Page<Notification>>;
  markRead(id: number): Promise<void>;
  markAllRead(): Promise<void>;
  /** Takes the whole line off the list, or brings it back. */
  setDismissed(id: number, isDismissed: boolean): Promise<void>;
}
export interface UnreadCountsRepository {
  current(signal?: AbortSignal): Promise<UnreadCounts>;
}
