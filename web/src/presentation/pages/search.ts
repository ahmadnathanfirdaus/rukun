import { key, rememberQuery, type PageMetaBuilder, type PageProps } from "compose-typescript";
import { search } from "../../di/search.ts";
import { toSearchType, type SearchType } from "../../domain/search/search.ts";
import { getString } from "../../resources/search/strings.ts";
import { rememberRetainedViewModel } from "../people/retained-view-model.ts";
import { NoQuery, SearchLayout, SearchResultsView } from "../search/search-screen.ts";
import { SearchViewModel } from "../search/search-view-model.ts";

export const meta: PageMetaBuilder = ({ locale }) => ({ title: `${getString(locale, "page_title")} | Rukun` });

const SearchPage = (_p: PageProps) => {
  const query = rememberQuery("q")?.trim() ?? "";
  const type = toSearchType(rememberQuery("type"));
  SearchLayout(query, type, () => {
    if (query) key(query, () => ResultsFor(query, type));
    else NoQuery();
  });
};

const ResultsFor = (query: string, type: SearchType) => {
  const vm = rememberRetainedViewModel(query, () => new SearchViewModel(query, search));
  SearchResultsView(vm, type);
};
export default SearchPage;
