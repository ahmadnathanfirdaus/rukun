import { mutableStateOf, type State } from "compose-typescript";
import type { ServerEvent } from "rukun-contract";
import type { LiveEvents } from "./live-store.ts";

/** News that someone should hear about, wherever they are in the app. */
export type Arrival = Extract<ServerEvent, { type: "message.new" | "notification.new" }>;

/**
 * Work behind every page: announcing news, push messages, and new versions. Its code is not part of the first download.
 * News that comes before it is there is kept, and starts the download.
 */
export class BackgroundTasks {
  private readonly needed = mutableStateOf(false);
  private listener: ((arrival: Arrival) => void) | null = null;
  private waiting: Arrival[] = [];

  constructor(live: Pick<LiveEvents, "on">) {
    live.on("message.new", (event) => this.receive(event));
    live.on("notification.new", (event) => this.receive(event));
  }

  get isNeeded(): State<boolean> { return this.needed; }
  readonly start = (): void => { this.needed.value = true; };

  /** Hands over everything that waits, and from then on every arrival at once. */
  listen(listener: (arrival: Arrival) => void): () => void {
    this.listener = listener;
    const arrivals = this.waiting;
    this.waiting = [];
    arrivals.forEach(listener);
    return () => {
      if (this.listener === listener) this.listener = null;
    };
  }
  private receive(arrival: Arrival): void {
    if (this.listener) return this.listener(arrival);
    this.waiting.push(arrival);
    this.start();
  }
}
