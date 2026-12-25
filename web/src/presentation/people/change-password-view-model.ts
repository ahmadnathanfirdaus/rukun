import { ViewModel, mutableStateOf } from "compose-typescript";
import { validatePasswordForm, type AccountRepository, type PasswordForm } from "../../domain/people/account.ts";
import type { FieldErrors } from "../../domain/people/people.ts";

export type PasswordNotice = "password_changed" | "password_too_many" | "password_failed" | null;
const EMPTY: PasswordForm = { current: "", next: "", repeated: "" };

export class ChangePasswordViewModel extends ViewModel {
  readonly form = mutableStateOf<PasswordForm>(EMPTY);
  readonly errors = mutableStateOf<FieldErrors>({});
  readonly notice = mutableStateOf<PasswordNotice>(null);
  readonly busy = mutableStateOf(false);

  constructor(private readonly account: AccountRepository) {
    super();
  }

  edit(change: Partial<PasswordForm>): void {
    this.form.value = { ...this.form.value, ...change };
    this.notice.value = null;
    const errors = { ...this.errors.value };
    for (const field of Object.keys(change)) delete errors[field];
    this.errors.value = errors;
  }

  submit(): void {
    if (this.busy.value) return;
    const { current, next } = this.form.value;
    this.errors.value = validatePasswordForm(this.form.value);
    this.notice.value = null;
    if (Object.keys(this.errors.value).length) return;
    this.busy.value = true;
    this.viewModelScope.launch(async (signal) => {
      try {
        const result = await this.account.changePassword(current, next);
        if (signal.aborted) return;
        if (result.outcome === "invalid") this.errors.value = result.errors;
        else if (result.outcome === "too_many") this.notice.value = "password_too_many";
        else {
          this.form.value = EMPTY;
          this.notice.value = "password_changed";
        }
      } catch {
        this.notice.value = "password_failed";
      } finally {
        this.busy.value = false;
      }
    });
  }
}
