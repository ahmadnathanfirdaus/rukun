import { ViewModel, mutableStateOf, type State } from "compose-typescript";
import type { Credentials, Me, Registration } from "rukun-contract";
import { addressIn, pageLanguage } from "../../resources/locales.ts";
import type { PasskeySignInResult, SessionRepository, SignInResult } from "../../domain/session/session.ts";

export type SessionStatus = "checking" | "signed_in" | "signed_out" | "unreachable";
interface Connection {
  connect(): void;
  disconnect(): void;
}

/** Who is using the app. The live connection follows the session. */
export class SessionViewModel extends ViewModel {
  private readonly user = mutableStateOf<Me | null>(null);
  private readonly phase = mutableStateOf<SessionStatus>("checking");

  /** `forgetDevice` runs before signing out, while the server still knows who asks. It must not fail. */
  constructor(private readonly repository: SessionRepository, private readonly connection: Connection, private readonly forgetDevice: () => Promise<void>) {
    super();
  }

  get me(): State<Me | null> { return this.user; }
  get status(): State<SessionStatus> { return this.phase; }

  check(): void {
    this.phase.value = "checking";
    this.viewModelScope.launch(async (signal) => {
      try {
        const me = await this.repository.me(signal);
        if (!signal.aborted) this.enter(me);
      } catch {
        if (!signal.aborted) this.phase.value = "unreachable";
      }
    });
  }

  signIn(credentials: Credentials): Promise<SignInResult> {
    return this.finish(this.repository.signIn(credentials));
  }
  signInAsDemo(): Promise<SignInResult> {
    return this.finish(this.repository.signInAsDemo());
  }
  async signInWithPasskey(): Promise<PasskeySignInResult> {
    const result = await this.repository.signInWithPasskey();
    if (result.outcome === "ok") this.enter(result.me);
    return result;
  }
  register(registration: Registration): Promise<SignInResult> {
    return this.finish(this.repository.register(registration));
  }
  async signOut(): Promise<void> {
    await this.forgetDevice();
    await this.repository.signOut();
    // A fresh page drops everything that was loaded for this person.
    location.assign(addressIn("/", pageLanguage()));
  }
  /** After editing the own profile. */
  updateMe(change: Partial<Me>): void {
    if (this.user.value) this.user.value = { ...this.user.value, ...change };
  }

  private async finish(request: Promise<SignInResult>): Promise<SignInResult> {
    const result = await request;
    if (result.outcome === "ok") this.enter(result.me);
    return result;
  }
  private enter(me: Me | null): void {
    this.user.value = me;
    this.phase.value = me ? "signed_in" : "signed_out";
    if (me) this.connection.connect();
    else this.connection.disconnect();
  }
}
