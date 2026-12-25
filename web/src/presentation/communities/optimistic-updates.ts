export interface OptimisticOptions<T, Change> {
  /** What the item looks like once the change succeeds. */
  preview: (item: T, change: Change) => T;
  /** Resolves to the item as confirmed by the server. */
  send: (item: T, change: Change) => Promise<T>;
  show: (item: T) => void;
  onFailed: (error: unknown) => void;
}

/**
 * Shows a change at once and takes it back when the server refuses.
 * While a request is on its way, further changes to the same item wait, and only the last one is sent.
 */
export class OptimisticUpdates<T extends { id: number }, Change> {
  private readonly wanted = new Map<number, { change: Change }>();

  constructor(private readonly options: OptimisticOptions<T, Change>) {}

  apply(item: T, change: Change): void {
    const isSending = this.wanted.has(item.id);
    this.wanted.set(item.id, { change });
    this.options.show(this.options.preview(item, change));
    if (!isSending) void this.send(item);
  }

  private async send(item: T): Promise<void> {
    const { send, show, onFailed } = this.options;
    let confirmed = item;
    try {
      let sent: { change: Change };
      do {
        sent = this.wanted.get(item.id)!;
        confirmed = await send(confirmed, sent.change);
      } while (this.wanted.get(item.id) !== sent);
    } catch (error) {
      onFailed(error);
    } finally {
      this.wanted.delete(item.id);
      show(confirmed);
    }
  }
}
