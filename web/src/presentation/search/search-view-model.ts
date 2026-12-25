import { Pager, UiState, ViewModel, mutableStateOf, type PagingSource, type State } from "compose-typescript";
import type { GroupSummary, PersonCard, Post, SearchResults } from "rukun-contract";
import type { SearchRepository } from "../../domain/search/search.ts";

/** Results for one query. Each part starts to load when it is first looked at. A new query gets a new ViewModel, which cancels the old one. */
export class SearchViewModel extends ViewModel {
  private readonly found = mutableStateOf<UiState<SearchResults>>(UiState.loading);
  private isAsked = false;
  private peopleFound: Pager<PersonCard> | null = null;
  private groupsFound: Pager<GroupSummary> | null = null;

  constructor(readonly query: string, private readonly repository: Omit<SearchRepository, "suggest">) {
    super();
  }

  /** The start of every kind, for the first tab. */
  get overview(): State<UiState<SearchResults>> {
    if (!this.isAsked) this.load();
    return this.found;
  }
  get people(): Pager<PersonCard> {
    return this.peopleFound ??= new Pager({
      scope: this.viewModelScope, itemKey: (person) => person.id, source: (cursor, signal) => this.repository.people(this.query, { cursor, signal }),
    });
  }
  get groups(): Pager<GroupSummary> {
    return this.groupsFound ??= new Pager({
      scope: this.viewModelScope, itemKey: (group) => group.id, source: (cursor, signal) => this.repository.groups(this.query, { cursor, signal }),
    });
  }
  /** The first posts were part of the overview already, when that is where someone came from. */
  readonly posts: PagingSource<Post> = async (cursor, signal) => {
    const overview = this.found.value;
    if (cursor === null && overview.status === "success") return overview.data.posts;
    return this.repository.posts(this.query, { cursor, signal });
  };

  readonly load = (): void => {
    this.isAsked = true;
    this.found.value = UiState.loading;
    this.viewModelScope.launch(async (signal) => {
      try {
        const results = await this.repository.overview(this.query, signal);
        if (!signal.aborted) this.found.value = UiState.success(results);
      } catch (error) {
        if (!signal.aborted) this.found.value = UiState.error(error);
      }
    });
  };
}
