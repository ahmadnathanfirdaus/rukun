import { Element, Modifier, key, rememberLocale, type PaginationState } from "compose-typescript";
import { AlertDialog, ChipGroup, Colors, FilterChip, Text, TextField } from "compose-typescript/ui";
import { LISTING_SORTS, LISTING_STATUSES, type ListingStatus, type OwnListingsQuery } from "../../../../domain/communities/marketplace/own-listings.ts";
import { stringResource as commonString } from "../../../../resources/common/strings.ts";
import { stringResource as marketString } from "../../../../resources/communities/marketplace/strings.ts";
import { stringResource } from "../../../../resources/communities/own-listings/strings.ts";
import { Card } from "../../../shared/card.ts";
import { SidebarPage } from "../../../shared/columns.ts";
import { EmptyState } from "../../../shared/states.ts";
import { Type } from "../../../theme/theme.ts";
import { rememberNavigate } from "../../navigation.ts";
import { SideColumn } from "../../side-menu.ts";
import { MarketplaceMenu } from "../marketplace-menu.ts";
import { sortText } from "./own-listings-parts.ts";
import { OwnListingsTable } from "./own-listings-table.ts";
import type { OwnListingsViewModel } from "./own-listings-view-model.ts";

export const OwnListingsScreen = (vm: OwnListingsViewModel, pagination: PaginationState, query: OwnListingsQuery) => {
  SidebarPage(() => SideColumn(marketString("market_title"), () => MarketplaceMenu("mine")), () => {
    Card(() => {
      Text(marketString("market_mine"), { as: "h2", style: Type.section });
      OwnListingsTable({
        vm, pagination, query, toolbar: () => Filters(vm, query.status), empty: () => NoListings(vm, query.status !== "all" || Boolean(query.query)),
      });
      CurrentOrder(pagination);
    });
  });
  DeleteQuestion(vm);
};

const Filters = (vm: OwnListingsViewModel, status: ListingStatus) => {
  Element("search", { modifier: Modifier.fillMaxWidth().css({ display: "flex", "flex-wrap": "wrap", "align-items": "center", gap: "12px" }) }, () => {
    TextField({
      label: stringResource("own_search"), hideLabel: true, placeholder: stringResource("own_search"), type: "search", maxLength: 100,
      value: vm.draft.value, onValueChange: (text) => vm.edit(text), onSubmit: () => vm.search(), modifier: Modifier.css({ flex: "1 1 220px", width: "auto", "min-width": "0" }),
    });
    ChipGroup({ label: stringResource("own_column_status"), selectionMode: "single" }, () => {
      for (const choice of LISTING_STATUSES) {
        key(choice, () => FilterChip({ label: stringResource(`own_status_${choice}`), selected: choice === status, onClick: () => vm.filterBy(choice) }));
      }
    });
  });
};

/** Says the order in words, also to screen readers when it changes. */
const CurrentOrder = ({ sort }: PaginationState) => {
  const locale = rememberLocale();
  const column = LISTING_SORTS.find((name) => name === sort?.column);
  Text(column ? stringResource("own_sorted", sortText(locale, column, sort!.descending)) : "", {
    as: "p", style: Type.small, color: Colors.muted, modifier: Modifier.attr("role", "status"),
  });
};

const NoListings = (vm: OwnListingsViewModel, isNarrowed: boolean) => {
  const navigate = rememberNavigate();
  EmptyState(isNarrowed
    ? { title: marketString("market_empty"), icon: "search", action: { label: marketString("market_clear"), onClick: () => vm.clearFilters() } }
    : { title: marketString("market_empty_mine"), icon: "store", action: { label: marketString("market_sell"), onClick: () => navigate("/marketplace/new") } });
};

/** One question, however many there are. */
const DeleteQuestion = (vm: OwnListingsViewModel) => {
  const chosen = vm.deleting.value;
  const isOne = chosen?.title !== undefined;
  AlertDialog({
    open: chosen !== null, destructive: true, loading: vm.isBusy.value,
    title: isOne ? marketString("listing_delete_title", chosen.title!) : stringResource("own_delete_many_title", chosen?.count ?? 0),
    text: isOne ? marketString("listing_delete_body") : stringResource("own_delete_many_body"),
    confirmLabel: isOne ? marketString("listing_delete") : stringResource("own_selected_delete"), dismissLabel: commonString("cancel"),
    onDismissRequest: () => vm.keep(), onConfirm: () => vm.remove(),
  });
};
