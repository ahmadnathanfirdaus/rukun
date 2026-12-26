import {
  DisposableEffect, Modifier, remember, rememberLocale, type Content, type PaginationState,
} from "compose-typescript";
import {
  Button, DataTable, Text, rememberDataTableState, toCsv, type DataColumn, type DataTableSelection,
} from "compose-typescript/ui";
import { dateOf, localDateTimeAt, systemTimeZone } from "compose-typescript/date";
import type { ListingSort, ListingSummary } from "rukun-contract";
import { LISTING_SORTS, startsDescending, type OwnListingsQuery } from "../../../../domain/communities/marketplace/own-listings.ts";
import { stringResource as commonString } from "../../../../resources/common/strings.ts";
import { getString as getMarketString, stringResource as marketString } from "../../../../resources/communities/marketplace/strings.ts";
import { getString, stringResource } from "../../../../resources/communities/own-listings/strings.ts";
import { Type } from "../../../theme/theme.ts";
import { formatDay } from "../../dates.ts";
import { priceLabel } from "../price.ts";
import { ListingActions } from "./listing-actions.ts";
import { pageLabels } from "../../../shared/table-labels.ts";
import { ListingName, ListingStatusLabel, listingTableLabels } from "./own-listings-parts.ts";
import type { OwnListingsViewModel } from "./own-listings-view-model.ts";

/** Below this width the columns do not fit next to each other, and rows become cards. */
const CARDS_BELOW = 800;
const oneLine = Modifier.css({ "white-space": "nowrap" });

const columnsOf = (vm: OwnListingsViewModel, locale: string): DataColumn<ListingSummary>[] => {
  const sorted = (id: ListingSort) => ({ id, descendingFirst: startsDescending(id) });
  return [
    { ...sorted("title"), header: getString(locale, "own_column_title"), value: (l) => l.title, cell: ListingName, interactive: true, minWidth: 180, hideable: false },
    { ...sorted("price"), header: getString(locale, "own_column_price"), value: (l) => l.price, cell: (l) => Text(priceLabel(l.price, locale), { style: Type.body, modifier: oneLine }), width: 125 },
    {
      id: "status", header: getString(locale, "own_column_status"), sortable: false, cell: (l) => ListingStatusLabel(l.isSold), width: 115,
      value: (l) => (l.isSold ? getMarketString(locale, "listing_sold") : getString(locale, "own_status_available")),
    },
    {
      ...sorted("created"), header: getString(locale, "own_column_date"), width: 170,
      value: (l) => dateOf(localDateTimeAt(l.createdAt, systemTimeZone())), cell: (l) => Text(formatDay(l.createdAt, locale), { style: Type.body }),
    },
    { id: "city", header: getString(locale, "own_column_city"), sortable: false, value: (l) => l.city, cell: (l) => Text(l.city, { style: Type.body }), width: 100 },
    { id: "actions", header: getString(locale, "own_column_actions"), cell: (l) => ListingActions(vm, l), interactive: true, width: 108, hideable: false },
  ];
};

export interface OwnListingsTableProps {
  vm: OwnListingsViewModel;
  pagination: PaginationState;
  query: OwnListingsQuery;
  toolbar: Content;
  empty: Content;
}
/** Sorting, pages, and the search are in the address; the server does the work. */
export const OwnListingsTable = ({ vm, pagination, query, toolbar, empty }: OwnListingsTableProps) => {
  const locale = rememberLocale();
  const columns = remember(vm, locale, () => columnsOf(vm, locale));
  const labels = remember(columns, () => listingTableLabels(locale, (header) => LISTING_SORTS.find((id) => columns.some((c) => c.id === id && c.header === header)) ?? "created"));
  const table = rememberDataTableState({ storageKey: "own-listings" });
  // Nobody should delete what is not in the list anymore.
  DisposableEffect(query.query, query.status, () => table.clearSelection());

  const page = vm.page.value;
  const status = vm.status.value;
  const exportAll = () => {
    const shown = columns.filter((column) => !table.hidden[column.id]);
    vm.exportAll((rows) => toCsv(rows, shown, locale), `${getString(locale, "own_file")}.csv`);
  };
  DataTable({
    caption: marketString("market_mine"), hideCaption: true, state: table, columns, labels, toolbar, empty,
    rows: page?.items ?? [], rowKey: (l) => l.id, rowLabel: (l) => l.title, cardsBelow: CARDS_BELOW,
    loading: status === "loading" || vm.isBusy.value, failed: status === "failed" ? commonString("load_failed") : null, onRetry: () => vm.retry(),
    // Before the first answer nobody knows how many pages there are.
    pagination: page?.totalItems ? { ...pagination, totalItems: page.totalItems, labels: pageLabels(locale, getString(locale, "own_pages")) } : undefined,
    selectable: true, selectionActions: (selection) => SelectionActions(vm, selection), hasViewMenu: true, onExport: exportAll,
  });
};

const SelectionActions = (vm: OwnListingsViewModel, selection: DataTableSelection<ListingSummary>) => {
  const { rows, keys } = selection;
  // Marking them as sold again would do nothing.
  const areSold = rows.length > 0 && rows.length === keys.length && rows.every((l) => l.isSold);
  const action = (label: string, onClick: () => void) =>
    Button({ variant: "text", size: "small", enabled: !vm.isBusy.value, onClick }, () => Text(label));
  action(stringResource(areSold ? "own_selected_available" : "own_selected_sold"), () => vm.setAllSold(selection, !areSold));
  action(stringResource("own_selected_delete"), () => vm.askToDeleteAll(selection));
};
