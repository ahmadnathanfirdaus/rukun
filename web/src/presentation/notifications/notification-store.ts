import { Pager } from "compose-typescript";
import type { Notification } from "rukun-contract";
import { mayReplace, replaces } from "../../domain/notifications/notification-list.ts";
import type { NotificationRepository } from "../../domain/notifications/notification-repository.ts";
import { LiveStore, type LiveEvents } from "./live-store.ts";
import type { UnreadCountsStore } from "./unread-counts-store.ts";

/** One list of notifications for the menu and the page. */
export class NotificationStore extends LiveStore {
  readonly list: Pager<Notification>;
  /** How to put back the lines that were dismissed here. */
  private readonly dismissed = new Map<number, () => void>();

  constructor(live: LiveEvents, private readonly repository: NotificationRepository, private readonly counts: UnreadCountsStore) {
    super(live);
    this.list = new Pager({
      scope: this.viewModelScope, itemKey: (n) => n.id, autoStart: false, source: (cursor, signal) => this.repository.latest(cursor, signal),
    });
    live.on("notification.new", ({ notification }) => this.receive(notification));
    live.on("counts", (event) => {
      if (event.counts.notifications === 0) this.showAllRead();
    });
  }

  /** Loads the first page when a menu or page needs it. */
  open(): void {
    if (!this.isOpened) this.list.refresh();
  }
  private get isOpened(): boolean {
    return this.list.hasLoaded || this.list.refreshState.status !== "idle";
  }

  /** The viewer follows the notification, so a failure is not worth a message. The next refresh shows it as unread again. */
  read(notification: Notification): void {
    if (notification.isRead) return;
    this.list.update(notification.id, (n) => ({ ...n, isRead: true }));
    this.changeUnread(-1);
    this.viewModelScope.launch(async () => {
      try {
        await this.repository.markRead(notification.id);
        this.counts.confirm();
      } catch {
        this.counts.refresh();
      }
    });
  }

  /** Resolves to false when the server refused and the marks are back. */
  async readAll(): Promise<boolean> {
    const undo = this.showAllRead();
    this.counts.change({ notifications: 0 });
    try {
      await this.repository.markAllRead();
      this.counts.confirm();
      return true;
    } catch {
      undo();
      this.counts.refresh();
      return false;
    }
  }

  /** Takes a line off the list, until something new happens there. Resolves to false when the server refused and it is back. */
  async dismiss(notification: Notification): Promise<boolean> {
    this.dismissed.set(notification.id, this.list.remove(notification.id));
    if (!notification.isRead) this.changeUnread(-1);
    return this.confirmDismissed(notification, true);
  }
  async restore(notification: Notification): Promise<boolean> {
    this.putBack(notification);
    return this.confirmDismissed(notification, false);
  }
  private putBack(notification: Notification): void {
    const undo = this.dismissed.get(notification.id);
    if (!undo) return;
    undo();
    this.dismissed.delete(notification.id);
    if (!notification.isRead) this.changeUnread(1);
  }
  private async confirmDismissed(notification: Notification, isDismissed: boolean): Promise<boolean> {
    try {
      await this.repository.setDismissed(notification.id, isDismissed);
      this.counts.confirm();
      return true;
    } catch {
      if (isDismissed) this.putBack(notification);
      this.counts.refresh();
      return false;
    }
  }
  private changeUnread(by: 1 | -1): void {
    this.counts.change({ notifications: Math.max(0, this.counts.current.value.notifications + by) });
  }

  protected override refresh(): void {
    if (this.isOpened) this.list.refresh();
  }

  /** Returns how to take it back. */
  private showAllRead(): () => void {
    const undo = this.list.items.filter((n) => !n.isRead).map((n) => this.list.update(n.id, (x) => ({ ...x, isRead: true })));
    return () => undo.forEach((takeBack) => takeBack());
  }

  private receive(notification: Notification): void {
    const { list } = this;
    if (!this.isOpened) return;
    const isUnclear = list.items.some((old) => mayReplace(notification, old));
    for (const old of list.items) if (old.id !== notification.id && replaces(notification, old)) list.remove(old.id);
    list.prepend(notification);
    if (isUnclear) list.refresh();
  }
}
