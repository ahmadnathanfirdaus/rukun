import { UiState, mutableStateOf, type State, type ViewModelScope } from "compose-typescript";

/** One thing loaded from the server, with a retry. Lists use a Pager instead. */
export class Loaded<T> {
  private readonly current = mutableStateOf<UiState<T>>(UiState.loading);

  constructor(private readonly scope: ViewModelScope, private readonly source: (signal: AbortSignal) => Promise<T>) {
    this.refresh();
  }

  get state(): State<UiState<T>> { return this.current; }

  /** Data that is already visible stays there until the new version arrives. */
  refresh(): void {
    if (this.current.value.status !== "success") this.current.value = UiState.loading;
    this.scope.launch(async (signal) => {
      try {
        const data = await this.source(signal);
        if (!signal.aborted) this.current.value = UiState.success(data);
      } catch (error) {
        if (!signal.aborted && this.current.value.status !== "success") this.current.value = UiState.error(error);
      }
    });
  }
  update(change: (data: T) => T): void {
    const now = this.current.value;
    if (now.status === "success") this.current.value = UiState.success(change(now.data));
  }
}
