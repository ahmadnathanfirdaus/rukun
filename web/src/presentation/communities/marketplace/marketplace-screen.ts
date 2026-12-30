import {
  Arrangement, Column, Element, LazyVerticalGrid, Modifier, key, mutableStateOf, remember, rememberLazyGridState, rememberLocale, visibleIn, type Pager,
} from "compose-typescript";
import { Button, ChipGroup, Colors, Drawer, FilterChip, Text, TextField } from "compose-typescript/ui";
import type { ListingCategory, ListingSummary } from "rukun-contract";
import { NO_FILTER, listingAddress, withCondition } from "../../../domain/communities/marketplace/listing-filter.ts";
import { LISTING_CATEGORIES, LISTING_CONDITIONS } from "../../../domain/communities/marketplace/listing.ts";
import { stringResource } from "../../../resources/communities/marketplace/strings.ts";
import { ActionButton } from "../../shared/buttons.ts";
import { SidebarPage } from "../../shared/columns.ts";
import { Icons } from "../../shared/icons.ts";
import { EmptyState } from "../../shared/states.ts";
import { Type } from "../../theme/theme.ts";
import { CardPlaceholders } from "../card-placeholders.ts";
import { rememberNavigate } from "../navigation.ts";
import { LoadWhileScrolling, MorePages, PagedContent } from "../paged.ts";
import { SideColumn, SideLink, SideList } from "../side-menu.ts";
import { ListingCard, ListingCardSkeleton } from "./listing-card.ts";
import { MarketplaceMenu } from "./marketplace-menu.ts";
import type { MarketplaceViewModel } from "./marketplace-view-model.ts";
import { PriceFilter } from "./price-fields.ts";
import { formatRupiah } from "./price.ts";

const COLUMNS = { base: 2, sm: 3, xl: 4 };
const GAP = 12;

export const MarketplaceScreen = (vm: MarketplaceViewModel) => {
  SidebarPage(() => MarketplaceSidebar(vm), () => Listings(vm));
};

const MarketplaceSidebar = (vm: MarketplaceViewModel) => {
  const { category } = vm.filter.value;
  SideColumn(stringResource("market_title"), () => {
    SearchField(vm);
    MarketplaceMenu(category ? null : "all");
    Column({ modifier: visibleIn({ from: "lg" }).fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(12) }, () => Filters(vm));
    CategoryLinks(vm);
    Column({ modifier: visibleIn({ until: "lg" }).fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(12) }, () => {
      CategoryChips(vm);
      FilterSheetButton(vm);
    });
  });
};

const Filters = (vm: MarketplaceViewModel) => {
  PriceFilter(vm);
  ConditionChips(vm);
};

/** The filters would push everything for sale off a small screen, so there they wait below its edge. */
const FilterSheetButton = (vm: MarketplaceViewModel) => {
  const isOpen = remember(() => mutableStateOf(false));
  const { conditions, minPrice, maxPrice } = vm.filter.value;
  const count = conditions.length + Number(minPrice !== null || maxPrice !== null);
  const label = stringResource("market_filters");
  ActionButton({
    label: count ? stringResource("market_filters_count", count) : label, icon: Icons.filter, tone: count ? "soft" : "neutral", onClick: () => { isOpen.value = true; },
    modifier: Modifier.fillMaxWidth().attr("aria-haspopup", "dialog"),
  });
  Drawer({ open: isOpen.value, onDismissRequest: () => { isOpen.value = false; }, label }, () => {
    Column({ modifier: Modifier.fillMaxWidth().padding(16), verticalArrangement: Arrangement.spacedBy(20) }, () => {
      Text(label, { as: "h2", style: Type.section });
      Filters(vm);
      Button({ onClick: () => { isOpen.value = false; }, modifier: Modifier.fillMaxWidth() }, () => Text(stringResource("market_filters_show")));
    });
  });
};

const SearchField = (vm: MarketplaceViewModel) => {
  Element("search", { modifier: Modifier.fillMaxWidth() }, () => {
    TextField({
      label: stringResource("market_search"), hideLabel: true, placeholder: stringResource("market_search"), type: "search", maxLength: 100,
      value: vm.draft.value.query, onValueChange: (query) => vm.edit({ query }), onSubmit: () => vm.apply(),
    });
  });
};

const CategoryLinks = (vm: MarketplaceViewModel) => {
  const filter = vm.filter.value;
  Column({ modifier: visibleIn({ from: "lg" }).fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(12) }, () => {
    Text(stringResource("market_categories"), { as: "h2", style: Type.title });
    SideList(stringResource("market_categories"), () => {
      for (const category of LISTING_CATEGORIES) {
        key(category, () => SideLink({
          href: listingAddress({ ...filter, category }), label: stringResource(`listing_category_${category}`), selected: filter.category === category,
        }));
      }
    });
  });
};

/** On phones and tablets. Pressing the chosen category again shows everything. */
const CategoryChips = (vm: MarketplaceViewModel) => {
  const navigate = rememberNavigate();
  const filter = vm.filter.value;
  const choose = (category: ListingCategory) => navigate(listingAddress({ ...filter, category: filter.category === category ? null : category }));
  ChipGroup({ label: stringResource("market_categories"), scrollable: true }, () => {
    for (const category of LISTING_CATEGORIES) {
      key(category, () => FilterChip({
        label: stringResource(`listing_category_${category}`), selected: filter.category === category, onClick: () => choose(category),
      }));
    }
  });
};

/** Several can be chosen at once: "new" and "like new" together is what many people look for. */
const ConditionChips = (vm: MarketplaceViewModel) => {
  const navigate = rememberNavigate();
  const filter = vm.filter.value;
  const label = stringResource("listing_condition");
  Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(8) }, () => {
    Text(label, { style: Type.title, modifier: Modifier.attr("aria-hidden", "true") });
    ChipGroup({ label, selectionMode: "multiple" }, () => {
      for (const condition of LISTING_CONDITIONS) {
        key(condition, () => FilterChip({
          label: stringResource(`listing_condition_${condition}`), selected: filter.conditions.includes(condition),
          onClick: () => navigate(listingAddress(withCondition(filter, condition))),
        }));
      }
    });
  });
};

const Listings = (vm: MarketplaceViewModel) => {
  const address = listingAddress(vm.filter.value);
  const isNarrowed = address !== listingAddress(NO_FILTER);
  const results = vm.results.value;
  Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(16) }, () => {
    ResultsTitle(vm);
    // Another filter starts empty, instead of keeping the old cards for a moment.
    key(address, () => PagedContent({
      pager: results,
      loading: () => CardPlaceholders({ columns: COLUMNS, gap: GAP }, ListingCardSkeleton),
      empty: () => EmptyState({
        title: stringResource("market_empty"), body: stringResource("market_empty_body"), icon: "search",
        ...(isNarrowed && { action: { label: stringResource("market_clear"), onClick: () => vm.clearFilters() } }),
      }),
    }, (items) => ListingGrid(results, items)));
  });
};

const ListingGrid = (pager: Pager<ListingSummary>, listings: readonly ListingSummary[]) => {
  const grid = rememberLazyGridState();
  LoadWhileScrolling(pager, grid);
  LazyVerticalGrid({ state: grid, label: stringResource("market_title"), columns: COLUMNS, gap: GAP }, ({ item, items }) => {
    items(listings, { key: (listing) => listing.id, contentType: () => "listing" }, ListingCard);
    if (pager.hasMore) item({ key: "more", span: "full" }, () => MorePages(pager));
  });
};

const ResultsTitle = (vm: MarketplaceViewModel) => {
  const locale = rememberLocale();
  const { category, conditions, query, minPrice, maxPrice } = vm.filter.value;
  const [from, to] = [minPrice, maxPrice].map((price) => (price == null ? null : formatRupiah(price, locale)));
  const range = from && to ? stringResource("market_between", from, to)
    : from ? stringResource("market_from", from)
    : to ? stringResource("market_up_to", to) : null;
  Column({ verticalArrangement: Arrangement.spacedBy(4) }, () => {
    Text(stringResource(category ? `listing_category_${category}` : "market_all"), { as: "h2", style: Type.section });
    const details = [query && `"${query}"`, ...conditions.map((c) => stringResource(`listing_condition_${c}`)), range].filter(Boolean).join(" · ");
    if (details) Text(details, { as: "p", style: Type.body, color: Colors.muted });
  });
};
