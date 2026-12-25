import { mutableStateOf, type State } from "compose-typescript";
import type { UnreadCounts } from "rukun-contract";
import type { UnreadCountsRepository } from "../../domain/notifications/notification-repository.ts";
import { LiveStore, type LiveEvents } from "./live-store.ts";

/** Numbers for the red badges, shared by the header and the menus. */
export class UnreadCountsStore extends LiveStore {
  private readonly counts = mutableStateOf<UnreadCounts>({ notifications: 0, messages: 0, friendRequests: 0 });
  /** Goes up with every change, so a slow answer never overwrites something newer. */
  private version = 0;

  constructor(live: LiveEvents, private readonly repository: UnreadCountsRepository) {
    super(live);
    live.on("counts", (event) => this.set(event.counts));
  }

  get current(): State<UnreadCounts> { return this.counts; }

  /** Shows a change right away, before the server confirms it. */
  change(change: Partial<UnreadCounts>): void {
    this.set({ ...this.counts.value, ...change });
  }

  /** After the server accepted a change. It sends the new counts by itself, but only over the live connection. */
  confirm(): void {
    if (!this.live.isConnected.value) this.refresh();
  }

  override refresh(): void {
    const version = ++this.version;
    this.viewModelScope.launch(async (signal) => {
      try {
        const counts = await this.repository.current(signal);
        if (version === this.version) this.counts.value = counts;
      } catch {
        // The badges keep their last value; the next event or reconnect corrects them.
      }
    });
  }

  private set(counts: UnreadCounts): void {
    this.version++;
    this.counts.value = counts;
  }
}
