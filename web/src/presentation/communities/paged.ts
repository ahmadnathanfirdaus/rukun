import {
  LaunchedEffect, UiState, derivedStateOf, remember, rememberDelayedVisible, type Content, type LazyListState, type Pager,
} from "compose-typescript";
import { UiStateContent } from "compose-typescript/ui";
import { stringResource } from "../../resources/common/strings.ts";
import { ActionButton } from "../shared/buttons.ts";
import { ErrorNotice, RowSkeletons } from "../shared/states.ts";

const stateOf = <T>(pager: Pager<T>): UiState<readonly T[]> => {
  if (pager.hasLoaded) return UiState.success(pager.items);
  return pager.refreshState.status === "error" ? UiState.error(pager.refreshState.error) : UiState.loading;
};

/** Loading, failed, and empty around a lazy list or grid of its own shape. Plain lists use PagedItems. */
export const PagedContent = <T>(p: { pager: Pager<T>; loading?: Content; empty?: Content }, content: (items: readonly T[]) => void) => {
  const { pager } = p;
  UiStateContent({
    state: stateOf(pager), isEmpty: () => pager.isEmpty, onRetry: pager.retry,
    loading: p.loading ?? (() => RowSkeletons()), empty: p.empty, failed: (_, retry) => ErrorNotice(retry),
  }, content);
};

/** Loads the next page once the last items of a lazy list or grid come into view. */
export const LoadWhileScrolling = <T>(pager: Pager<T>, list: LazyListState) => {
  const last = remember(list, () => derivedStateOf(() => list.layoutInfo.visibleItemsInfo.at(-1)?.index ?? -1)).value;
  LaunchedEffect(last, pager.items, () => { if (last >= 0) pager.onItemVisible(last); });
};

/** The last item of a lazy list while there are more pages. The button does the same as scrolling, for the keyboard. */
export const MorePages = <T>(pager: Pager<T>) => {
  const { status } = pager.appendState;
  const isLoading = rememberDelayedVisible(status === "loading").value;
  if (status === "error") return ErrorNotice(pager.retry);
  if (isLoading) RowSkeletons(1);
  ActionButton({ label: stringResource("load_more"), loading: status === "loading", onClick: pager.loadMore });
};
