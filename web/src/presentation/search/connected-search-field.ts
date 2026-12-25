import { rememberViewModel } from "compose-typescript";
import { recentSearchesOf, search } from "../../di/search.ts";
import { rememberMe } from "../shell/locals.ts";
import type { SearchFieldView } from "./search-box-state.ts";
import { SearchBoxViewModel } from "./search-box-view-model.ts";
import { SearchField } from "./search-field.ts";

/** The part of the seam that is downloaded on first use: the search with its repository and history. */
export const ConnectedSearchField: SearchFieldView = (box, p) => {
  const me = rememberMe();
  const vm = rememberViewModel(() => new SearchBoxViewModel(search, recentSearchesOf(me.id)));
  SearchField(vm, box, p);
};
