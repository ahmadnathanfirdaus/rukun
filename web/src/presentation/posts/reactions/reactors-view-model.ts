import { UiState, ViewModel, mutableStateOf } from "compose-typescript";
import type { ReactionKind, Reactor } from "rukun-contract";
import { REACTION_KINDS } from "../../../domain/posts/reaction.ts";

export type ReactorTab = ReactionKind | "all";

/** Who reacted, with one tab per kind of reaction that was used. */
export class ReactorsViewModel extends ViewModel {
  readonly people = mutableStateOf<UiState<Reactor[]>>(UiState.loading);
  readonly tab = mutableStateOf<ReactorTab>("all");

  constructor(private readonly source: (signal: AbortSignal) => Promise<Reactor[]>) {
    super();
    this.load();
  }

  load(): void {
    this.people.value = UiState.loading;
    this.viewModelScope.launch(async (signal) => {
      try {
        const people = await this.source(signal);
        if (!signal.aborted) this.people.value = UiState.success(people);
      } catch (error) {
        if (!signal.aborted) this.people.value = UiState.error(error);
      }
    });
  }

  kinds(people: Reactor[]): ReactionKind[] {
    return REACTION_KINDS.filter((kind) => people.some((p) => p.kind === kind));
  }
}
