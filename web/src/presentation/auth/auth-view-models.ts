import { ViewModel, mutableStateOf } from "compose-typescript";
import type { Credentials, Registration } from "rukun-contract";
import { validateCredentials, validateRegistration } from "../../domain/session/registration.ts";
import type { FieldErrors, SignInResult } from "../../domain/session/session.ts";

/** The part of the session that these forms need. */
export interface Authenticator {
  signIn(credentials: Credentials): Promise<SignInResult>;
  signInAsDemo(): Promise<SignInResult>;
  register(registration: Registration): Promise<SignInResult>;
}
export type AuthNotice = "too_many" | "unavailable" | null;

/** Shared by both forms: values, errors, and one request at a time. */
abstract class FormViewModel<T extends object> extends ViewModel {
  readonly form;
  readonly errors = mutableStateOf<FieldErrors>({});
  readonly notice = mutableStateOf<AuthNotice>(null);
  readonly busy = mutableStateOf(false);

  constructor(empty: T) {
    super();
    this.form = mutableStateOf<T>(empty);
  }

  edit(change: Partial<T>): void {
    this.form.value = { ...this.form.value, ...change };
    const errors = { ...this.errors.value };
    for (const field of Object.keys(change)) delete errors[field];
    this.errors.value = errors;
  }

  protected send(errors: FieldErrors, request: () => Promise<SignInResult>): void {
    this.errors.value = errors;
    this.notice.value = null;
    if (Object.keys(errors).length || this.busy.value) return;
    this.busy.value = true;
    this.viewModelScope.launch(async (signal) => {
      try {
        const result = await request();
        if (signal.aborted) return; // signed in, so this form is gone
        if (result.outcome === "invalid") this.errors.value = result.errors;
        else if (result.outcome !== "ok") this.notice.value = result.outcome;
      } finally {
        this.busy.value = false;
      }
    });
  }
}

export class SignInViewModel extends FormViewModel<Credentials> {
  /** Which of the two buttons is waiting. */
  readonly enteringDemo = mutableStateOf(false);

  constructor(private readonly auth: Authenticator) {
    super({ email: "", password: "" });
  }
  submit(): void {
    if (this.busy.value) return;
    this.enteringDemo.value = false;
    this.send(validateCredentials(this.form.value), () => this.auth.signIn(this.form.value));
  }
  enterDemo(): void {
    if (this.busy.value) return;
    this.enteringDemo.value = true;
    this.send({}, () => this.auth.signInAsDemo());
  }
}

export class RegisterViewModel extends FormViewModel<Registration> {
  constructor(private readonly auth: Authenticator) {
    super({ firstName: "", lastName: "", email: "", password: "", birthday: "" });
  }
  submit(): void {
    this.send(validateRegistration(this.form.value), () => this.auth.register(this.form.value));
  }
}
