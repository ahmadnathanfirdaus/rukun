import { DisposableEffect, rememberSuggestions } from "compose-typescript";
import { SearchBar } from "compose-typescript/ui";
import { searchPath } from "../../domain/search/search.ts";
import { stringResource as boxString } from "../../resources/search/box/strings.ts";
import { stringResource } from "../../resources/search/strings.ts";
import { RecentSearchList } from "./recent-search-list.ts";
import type { SearchBoxState, SearchFieldProps } from "./search-box-state.ts";
import type { SearchBoxViewModel } from "./search-box-view-model.ts";
import { SEARCH_LENGTH } from "./search-stand-in.ts";
import { SuggestionList } from "./suggestion-list.ts";

/** The search in the header with suggestions while typing, and earlier searches before that. */
export const SearchField = (vm: SearchBoxViewModel, box: SearchBoxState, { current, onOpen }: SearchFieldProps) => {
  const { text } = box;
  const expanded = box.expanded.value;
  // Nobody sees suggestions for the text of the search page until they come back to the field.
  const suggestions = rememberSuggestions(expanded ? text.value : "", { load: vm.suggest });
  DisposableEffect(box, () => {
    if (box.missed) vm.remember(box.missed);
    box.missed = null;
  });

  const open = (path: string) => {
    box.setExpanded(false);
    onOpen(path);
  };
  /** To a person or group, so the typed text has done its work. */
  const leaveTo = (path: string) => {
    text.value = current;
    open(path);
  };
  const search = (query: string) => {
    vm.remember(query);
    text.value = query;
    open(searchPath(query));
  };

  SearchBar({
    value: text.value, onValueChange: (typed) => { text.value = typed; }, expanded, onExpandedChange: box.setExpanded, onSearch: search,
    label: boxString("search_label"), clearLabel: stringResource("search_clear"), closeLabel: boxString("search_close"),
    maxLength: SEARCH_LENGTH, inlineFrom: "lg", panelWidth: 340, dismissOnBack: true,
  }, () => {
    if (text.value.trim()) SuggestionList({ query: text.value.trim(), found: suggestions.options, onSearch: search, onOpen: leaveTo });
    else RecentSearchList({ searches: vm.recent.value, onSearch: search, onForget: (query) => vm.forget(query), onForgetAll: () => vm.forgetAll() });
  });
};
