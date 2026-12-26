import { type Content, type GridProps, type Pager } from "compose-typescript";
import { InfiniteList } from "compose-typescript/ui";
import { stringResource } from "../../resources/common/strings.ts";
import { ErrorNotice, RowSkeletons } from "./states.ts";

export interface PagedItemsProps<T> {
  pager: Pager<T>;
  /** Name of the list for screen readers. */
  label?: string;
  /** Cards next to each other instead of a list. */
  columns?: GridProps["columns"];
  gap?: number;
  /** Instead of the first page. Rows with a round picture by default. */
  loading?: Content;
  empty: Content;
  end?: Content;
}
/** An endless list with the states every list in Rukun shows. */
export const PagedItems = <T>(p: PagedItemsProps<T>, item: (item: T) => void) => {
  InfiniteList({
    pager: p.pager, label: p.label, columns: p.columns, gap: p.gap, empty: p.empty, end: p.end,
    loading: p.loading ?? (() => RowSkeletons()),
    loadingMore: () => RowSkeletons(1),
    failed: (_, retry) => ErrorNotice(retry),
    labels: { loadMore: stringResource("load_more") },
  }, item);
};
