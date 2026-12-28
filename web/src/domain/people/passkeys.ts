import type { Passkey } from "rukun-contract";

/** "cancelled": the person closed the question of the device. "exists": this device has one for the account already. */
export type PasskeyProblem = "cancelled" | "exists" | "unsupported" | "refused" | "unavailable";

export interface PasskeyRepository {
  list(signal?: AbortSignal): Promise<Passkey[]>;
  /** Asks the device to make one. null when it worked. */
  add(): Promise<PasskeyProblem | null>;
  remove(id: string): Promise<void>;
}
