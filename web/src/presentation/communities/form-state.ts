import { derivedStateOf, mutableStateOf, type State, type ViewModelScope } from "compose-typescript";
import type { FieldErrors, SaveResult } from "../../domain/communities/save-result.ts";
import type { Notify } from "./notices.ts";

export interface FormOptions<Values, Saved> {
  initial: Values;
  validate: (values: Values) => FieldErrors;
  save: (values: Values) => Promise<SaveResult<Saved>>;
  onSaved: (saved: Saved) => void;
  notify: Notify;
}

/** State of one form: values, an error code per field, and whether it is being saved. */
export class FormState<Values extends object, Saved> {
  /** Differs from what the form started with. */
  readonly isChanged: State<boolean>;
  private readonly current;
  private readonly problems = mutableStateOf<FieldErrors>({});
  private readonly isSaving = mutableStateOf(false);

  constructor(private readonly scope: ViewModelScope, private readonly options: FormOptions<Values, Saved>) {
    this.current = mutableStateOf(options.initial);
    this.isChanged = derivedStateOf(() => JSON.stringify(this.current.value) !== JSON.stringify(options.initial));
  }

  get values(): State<Values> { return this.current; }
  get errors(): State<FieldErrors> { return this.problems; }
  get saving(): State<boolean> { return this.isSaving; }

  /** A field that was marked invalid clears its error as soon as it is edited. */
  edit(change: Partial<Values>): void {
    this.current.value = { ...this.current.value, ...change };
    for (const field of Object.keys(change)) this.clearError(field);
  }
  clearError(field: string): void {
    if (!this.problems.value[field]) return;
    const { [field]: _, ...rest } = this.problems.value;
    this.problems.value = rest;
  }
  reset(): void {
    this.current.value = this.options.initial;
    this.problems.value = {};
  }

  submit(): void {
    if (this.isSaving.value) return;
    const values = this.current.value;
    const errors = this.options.validate(values);
    if (Object.keys(errors).length) return this.reject(errors);
    this.problems.value = {};
    this.isSaving.value = true;
    this.scope.launch(async (signal) => {
      const result = await this.options.save(values).catch((): SaveResult<Saved> => ({ outcome: "unavailable" }));
      if (signal.aborted) return;
      this.isSaving.value = false;
      if (result.outcome === "ok") this.options.onSaved(result.value);
      else if (result.outcome === "invalid") this.reject(result.errors);
      else this.options.notify("action_failed");
    });
  }

  private reject(errors: FieldErrors): void {
    this.problems.value = errors;
    this.options.notify("notice_form_fix");
  }
}
