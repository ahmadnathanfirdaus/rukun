import type { Credentials, Me, Registration, ValidationErrors } from "rukun-contract";

export type FieldErrors = ValidationErrors["fields"];
export type SignInResult = { outcome: "ok"; me: Me } | { outcome: "invalid"; errors: FieldErrors } | { outcome: "too_many" } | { outcome: "unavailable" };

export interface SessionRepository {
  /** null when nobody is signed in. */
  me(signal?: AbortSignal): Promise<Me | null>;
  signIn(credentials: Credentials): Promise<SignInResult>;
  signInAsDemo(): Promise<SignInResult>;
  register(registration: Registration): Promise<SignInResult>;
  signOut(): Promise<void>;
}
