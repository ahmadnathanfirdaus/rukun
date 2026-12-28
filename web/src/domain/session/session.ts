import type { Credentials, Me, Registration, ValidationErrors } from "rukun-contract";
import type { PasskeyProblem } from "../people/passkeys.ts";

export type FieldErrors = ValidationErrors["fields"];
export type SignInResult = { outcome: "ok"; me: Me } | { outcome: "invalid"; errors: FieldErrors } | { outcome: "too_many" } | { outcome: "unavailable" };

export type PasskeySignInResult = { outcome: "ok"; me: Me } | { outcome: PasskeyProblem };

export interface SessionRepository {
  /** null when nobody is signed in. */
  me(signal?: AbortSignal): Promise<Me | null>;
  signIn(credentials: Credentials): Promise<SignInResult>;
  signInAsDemo(): Promise<SignInResult>;
  /** Asks the device who it is. */
  signInWithPasskey(): Promise<PasskeySignInResult>;
  register(registration: Registration): Promise<SignInResult>;
  signOut(): Promise<void>;
}
