import { FormState, ViewModel, mutableStateOf, type FormScope, type State } from "compose-typescript";
import type { Credentials, Interest, Registration } from "rukun-contract";
import { validateCredentials, validateRegistration } from "../../domain/session/registration.ts";
import type { FieldErrors, SignInResult } from "../../domain/session/session.ts";
import { pageLanguage } from "../../resources/locales.ts";
import { getString } from "../../resources/auth/strings.ts";
import { errorsFrom, rulesFrom, type SayProblem } from "../shared/domain-rules.ts";

/** The part of the session that these forms need. */
export interface Authenticator {
  signIn(credentials: Credentials): Promise<SignInResult>;
  signInAsDemo(): Promise<SignInResult>;
  register(registration: Registration): Promise<SignInResult>;
}

/** The code of the domain, or what is wrong with the whole attempt, in the language of the page. */
const ERROR = {
  required: "error_required", invalid: "error_invalid", too_long: "error_too_long", too_short: "error_too_short",
  taken: "error_taken", wrong: "error_wrong",
} as const;
const sayProblem: SayProblem = (field, code) => getString(pageLanguage(), field === "birthday" && code !== "required" ? "error_age" : ERROR[code]);
const sayFailure = (outcome: "too_many" | "unavailable"): string => getString(pageLanguage(), outcome);

interface AuthFormOptions<T> {
  initial: T;
  fields: readonly (keyof T & string)[];
  validate: (values: T) => FieldErrors;
  send: (values: T) => Promise<SignInResult>;
}
const createAuthForm = <T extends object>(scope: FormScope, { initial, fields, validate, send }: AuthFormOptions<T>): FormState<T> => new FormState<T>({
  scope, initial, rules: rulesFrom(fields, validate, sayProblem),
  onSubmit: async (values) => {
    const result = await send(values);
    if (result.outcome === "invalid") return { errors: errorsFrom(result.errors, sayProblem) };
    if (result.outcome !== "ok") return { errors: { "": () => sayFailure(result.outcome as "too_many" | "unavailable") } };
    return undefined;
  },
});

export class SignInViewModel extends ViewModel {
  readonly form: FormState<Credentials>;
  private readonly entering = mutableStateOf(false);
  private readonly demoFailure = mutableStateOf<"too_many" | "unavailable" | null>(null);

  constructor(private readonly auth: Authenticator) {
    super();
    this.form = createAuthForm<Credentials>(this.viewModelScope, {
      initial: { email: "", password: "" }, fields: ["email", "password"], validate: validateCredentials,
      send: (credentials) => {
        this.demoFailure.value = null;
        return auth.signIn(credentials);
      },
    });
  }
  /** The demo account is on its way. */
  get isEnteringDemo(): State<boolean> { return this.entering; }
  get isBusy(): boolean { return this.entering.value || this.form.isSubmitting; }
  /** What is wrong with the whole attempt, not with one field. */
  get problem(): string | null {
    const failure = this.demoFailure.value;
    return failure ? sayFailure(failure) : this.form.error;
  }

  enterDemo(): void {
    if (this.isBusy) return;
    this.entering.value = true;
    this.demoFailure.value = null;
    this.viewModelScope.launch(async (signal) => {
      const result = await this.auth.signInAsDemo();
      if (signal.aborted) return; // signed in, so this form is gone
      this.entering.value = false;
      if (result.outcome === "too_many" || result.outcome === "unavailable") this.demoFailure.value = result.outcome;
    });
  }
}

/** What may stay empty is empty here, and left out when it is sent. */
export type RegisterForm = Omit<Registration, "city" | "interests"> & { city: string; interests: Interest[] };

export class RegisterViewModel extends ViewModel {
  readonly form: FormState<RegisterForm>;

  constructor(auth: Authenticator) {
    super();
    this.form = createAuthForm<RegisterForm>(this.viewModelScope, {
      initial: { firstName: "", lastName: "", email: "", password: "", birthday: "", city: "", interests: [] },
      fields: ["firstName", "lastName", "email", "password", "birthday"], validate: validateRegistration,
      send: ({ city, interests, ...registration }) => auth.register({ ...registration, ...(city && { city }), ...(interests.length > 0 && { interests }) }),
    });
  }
}
