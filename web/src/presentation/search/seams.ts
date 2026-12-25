import { LocalRouter, rememberQuery, rememberRoute } from "compose-typescript";
import { SearchBox as Box } from "./search-box.ts";

const loadField = async () => (await import("./connected-search-field.ts")).ConnectedSearchField;

/** Search field in the header with suggestions while typing. Owned by the people feature. */
export const SearchBox = () => {
  const router = LocalRouter.current;
  const query = rememberQuery("q");
  const isSearchPage = rememberRoute().path === "/search";
  Box({ current: (isSearchPage && query) || "", onOpen: (path) => router.navigate(router.href(path)), loadField });
};
