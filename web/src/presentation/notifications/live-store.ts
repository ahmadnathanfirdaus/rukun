import { DisposableEffect, ViewModel, type State } from "compose-typescript";
import type { ClientEvent, ServerEvent } from "rukun-contract";

/** The part of the realtime client that features use. */
export interface LiveEvents {
  readonly isConnected: State<boolean>;
  on<T extends ServerEvent["type"]>(type: T, listener: (event: Extract<ServerEvent, { type: T }>) => void): () => void;
  send(event: ClientEvent): void;
}

/** Data that lives as long as the tab and is kept up to date by events. */
export abstract class LiveStore extends ViewModel {
  private wasConnected: boolean | null = null;

  constructor(protected readonly live: LiveEvents) {
    super();
  }

  get isConnected(): State<boolean> { return this.live.isConnected; }

  /** Loads again whatever may have changed while there was no connection. */
  protected abstract refresh(): void;

  /** Safe to call from several places; only a change counts. */
  connectionChanged(isConnected: boolean): void {
    if (isConnected === this.wasConnected) return;
    const isFirst = this.wasConnected === null;
    this.wasConnected = isConnected;
    if (isConnected || isFirst) this.refresh();
  }
}

/** Refreshes the store after every reconnect. Shows nothing. */
export const KeepInSync = (store: LiveStore) => {
  const isConnected = store.isConnected.value;
  DisposableEffect(isConnected, () => store.connectionChanged(isConnected));
};
