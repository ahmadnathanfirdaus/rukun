import type { PushSubscriptionInput } from "rukun-contract";

/** Tells the server where to send news while Rukun is closed. */
export interface PushRepository {
  /** The public key that browsers subscribe with. */
  publicKey(): Promise<string>;
  /** Belongs to the session, so it has to be repeated after every sign-in. */
  save(subscription: PushSubscriptionInput): Promise<void>;
  remove(endpoint: string): Promise<void>;
}
