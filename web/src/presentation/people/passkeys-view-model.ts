import { UiState, ViewModel, mutableStateOf, type State } from "compose-typescript";
import type { Passkey } from "rukun-contract";
import type { PasskeyProblem, PasskeyRepository } from "../../domain/people/passkeys.ts";

export type PasskeyNotice = "added" | "remove_failed" | Exclude<PasskeyProblem, "cancelled">;

export class PasskeysViewModel extends ViewModel {
  private readonly list = mutableStateOf<UiState<Passkey[]>>(UiState.loading);
  private readonly said = mutableStateOf<PasskeyNotice | null>(null);
  private readonly adding = mutableStateOf(false);

  constructor(private readonly passkeys: PasskeyRepository) {
    super();
    this.refresh();
  }

  get all(): State<UiState<Passkey[]>> { return this.list; }
  get notice(): State<PasskeyNotice | null> { return this.said; }
  get isAdding(): State<boolean> { return this.adding; }

  refresh = (): void => {
    this.viewModelScope.launch(async (signal) => {
      try {
        const found = await this.passkeys.list(signal);
        if (!signal.aborted) this.list.value = UiState.success(found);
      } catch (error) {
        if (!signal.aborted) this.list.value = UiState.failed(this.list.value, error, this.refresh);
      }
    });
  };

  add(): void {
    if (this.adding.value) return;
    this.adding.value = true;
    this.said.value = null;
    this.viewModelScope.launch(async (signal) => {
      try {
        const problem = await this.passkeys.add();
        if (signal.aborted) return;
        if (problem !== "cancelled") this.said.value = problem ?? "added";
        if (!problem) this.refresh();
      } finally {
        this.adding.value = false;
      }
    });
  }

  remove(id: string): void {
    this.said.value = null;
    this.viewModelScope.launch(async (signal) => {
      try {
        await this.passkeys.remove(id);
      } catch {
        if (!signal.aborted) this.said.value = "remove_failed";
      }
      if (!signal.aborted) this.refresh();
    });
  }
}
