import { Pager, mutableStateOf, type Job, type PagingSource, type State, type ViewModelScope } from "compose-typescript";
import type { PersonCard } from "rukun-contract";

const TYPING_PAUSE_MS = 250;

interface Matches {
  /** The name these people were looked up with; empty for everyone. */
  query: string;
  pager: Pager<PersonCard>;
}

/** People that can be narrowed down by typing a name. */
export class PeopleList {
  private readonly typed = mutableStateOf("");
  private readonly shown;
  /** Everyone, whatever is typed. */
  readonly all: Pager<PersonCard>;
  private waiting: Job | null = null;

  constructor(private readonly scope: ViewModelScope, private readonly source: (query: string) => PagingSource<PersonCard>) {
    this.all = this.pagerFor("");
    this.shown = mutableStateOf<Matches>({ query: "", pager: this.all });
  }

  get query(): State<string> { return this.typed; }
  get visible(): State<Matches> { return this.shown; }

  search(text: string): void {
    this.typed.value = text;
    this.waiting?.cancel();
    const query = text.trim();
    if (!query) {
      this.shown.value = { query, pager: this.all };
      return;
    }
    this.waiting = this.scope.launch(async (signal) => {
      await new Promise((done) => setTimeout(done, TYPING_PAUSE_MS));
      // A list per query: a late answer to an older one ends up in a list that is no longer shown.
      if (!signal.aborted) this.shown.value = { query, pager: this.pagerFor(query) };
    });
  }

  /** Loads what is shown again, and everyone else with the next look at them. */
  refresh(): void {
    const { pager } = this.shown.value;
    pager.refresh();
    if (pager !== this.all) this.all.refresh();
  }

  private pagerFor(query: string): Pager<PersonCard> {
    return new Pager({ scope: this.scope, itemKey: (person) => person.id, source: this.source(query) });
  }
}
