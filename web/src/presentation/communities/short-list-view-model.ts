import { ViewModel, mutableStateOf, type State } from "compose-typescript";
import type { Page } from "rukun-contract";

/** The first few items for a small card on the home page. A failure hides the card instead of asking for attention. */
export class ShortListViewModel<T> extends ViewModel {
  private readonly loaded = mutableStateOf<T[] | null>(null);

  constructor(source: (signal: AbortSignal) => Promise<Page<T>>) {
    super();
    this.viewModelScope.launch(async (signal) => {
      const items = await source(signal).then((page) => page.items, () => []);
      if (!signal.aborted) this.loaded.value = items;
    });
  }

  /** null while loading. */
  get items(): State<T[] | null> { return this.loaded; }
}
