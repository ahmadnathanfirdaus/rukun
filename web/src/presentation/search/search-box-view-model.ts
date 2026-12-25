import { ViewModel, mutableStateOf, type State } from "compose-typescript";
import type { GroupSummary, PersonCard } from "rukun-contract";
import { withRecent, withoutRecent, type RecentSearches } from "../../domain/search/recent-searches.ts";
import type { SearchRepository } from "../../domain/search/search.ts";

export type Found = { kind: "person"; person: PersonCard } | { kind: "group"; group: GroupSummary };

/** What the search field in the header can offer: earlier searches, and people and groups for the typed text. */
export class SearchBoxViewModel extends ViewModel {
  private readonly searches;

  constructor(private readonly repository: Pick<SearchRepository, "suggest">, private readonly storage: RecentSearches) {
    super();
    this.searches = mutableStateOf(storage.load());
  }

  get recent(): State<string[]> { return this.searches; }

  readonly suggest = async (query: string, signal: AbortSignal): Promise<Found[]> => {
    const { people, groups } = await this.repository.suggest(query, signal);
    return [...people.map((person): Found => ({ kind: "person", person })), ...groups.map((group): Found => ({ kind: "group", group }))];
  };

  remember(text: string): void {
    // Another tab may have added something since.
    this.keep(withRecent(this.storage.load(), text));
  }
  forget(text: string): void {
    this.keep(withoutRecent(this.storage.load(), text));
  }
  forgetAll(): void {
    this.keep([]);
  }

  private keep(searches: string[]): void {
    this.searches.value = searches;
    this.storage.save(searches);
  }
}
