import type { DataTableLabels, PaginationLabels } from "compose-typescript/ui";
import { getString } from "../../resources/tables/strings.ts";

/** `navigation` names the pages of this table. */
export const pageLabels = (locale: string, navigation: string): PaginationLabels => ({
  navigation,
  first: getString(locale, "pages_first"), previous: getString(locale, "pages_previous"),
  next: getString(locale, "pages_next"), last: getString(locale, "pages_last"),
  page: (page) => getString(locale, "pages_page", page),
  position: (page, count) => getString(locale, "pages_position", page, count),
  pageSize: getString(locale, "pages_size"),
  range: (from, to, total) => getString(locale, "pages_range", from, to, total),
});

/** Everything a table can say. `own` has better words for the columns of one table. */
export const tableLabels = (locale: string, own: Partial<DataTableLabels> = {}): Partial<DataTableLabels> => ({
  search: getString(locale, "table_search"), results: (count) => getString(locale, "table_results", count), noMatches: getString(locale, "table_no_matches"),
  filters: getString(locale, "table_filters"), clearFilters: getString(locale, "table_clear_filters"), any: getString(locale, "table_any"),
  yes: getString(locale, "table_yes"), no: getString(locale, "table_no"), minimum: getString(locale, "table_minimum"), maximum: getString(locale, "table_maximum"),
  sortBy: getString(locale, "table_sort"), ascending: (header) => getString(locale, "table_up", header), descending: (header) => getString(locale, "table_down", header),
  selectRow: (title) => getString(locale, "table_select_row", title), selectPage: getString(locale, "table_select_page"),
  selectAll: (count) => getString(locale, "table_select_all", count), selected: (count) => getString(locale, "table_selected", count),
  clearSelection: getString(locale, "table_clear"), copy: getString(locale, "table_copy"), copied: getString(locale, "table_copied"),
  view: getString(locale, "table_view"), columns: getString(locale, "table_columns"), density: getString(locale, "table_density"),
  comfortable: getString(locale, "table_comfortable"), compact: getString(locale, "table_compact"), export: getString(locale, "table_export"),
  resize: (header) => getString(locale, "table_resize", header), details: (title) => getString(locale, "table_details", title),
  columnMenu: (header) => getString(locale, "table_column_menu", header), moveToStart: getString(locale, "table_move_start"), moveToEnd: getString(locale, "table_move_end"),
  columnMoved: (header, position, count) => getString(locale, "table_moved", header, position, count),
  pinToStart: getString(locale, "table_pin_start"), pinToEnd: getString(locale, "table_pin_end"), unpin: getString(locale, "table_unpin"), hideColumn: getString(locale, "table_hide"),
  ...own,
});
