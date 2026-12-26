import { Alignment, Arrangement, Column, Element, LocalRouter, Modifier, key, lazyComposable, type Pager } from "compose-typescript";
import { ChipGroup, Colors, LinkButton, NavigationTabs, SuggestionChip, Text, UiStateContent } from "compose-typescript/ui";
import type { Page } from "rukun-contract";
import { INTERESTS } from "../../domain/people/interests.ts";
import { searchPath, SEARCH_TYPES, type SearchType } from "../../domain/search/search.ts";
import { stringResource as interestString } from "../../resources/people/interests/strings.ts";
import { stringResource as common } from "../../resources/common/strings.ts";
import { stringResource } from "../../resources/search/strings.ts";
import { PersonRow } from "../people/person-row.ts";
import { Card } from "../shared/card.ts";
import { CenterColumn } from "../shared/columns.ts";
import { PagedItems } from "../shared/paged-items.ts";
import { EmptyState, ErrorNotice, PostSkeletons, RowSkeletons } from "../shared/states.ts";
import { Tones, Type } from "../theme/theme.ts";
import { GroupRow } from "./group-row.ts";
import type { SearchViewModel } from "./search-view-model.ts";

/** Below people and groups, so their code can arrive while someone reads those. */
const FoundPosts = lazyComposable(() => import("../posts/post-feed.ts").then((m) => m.PostFeed), {
  placeholder: () => PostSkeletons(), error: (_, retry) => ErrorNotice(retry),
});

const WIDTH = 680;
const GROUP_GAP = 8;

/** What was searched for and the kinds of results, on one white surface across the page like that of a profile. */
export const SearchLayout = (query: string, type: SearchType, content: () => void) => {
  Column({ as: "header", modifier: Modifier.fillMaxWidth().background(Colors.surface).shadow(Tones.shadow), horizontalAlignment: Alignment.CenterHorizontally }, () => {
    Column({ modifier: Modifier.fillMaxWidth().widthIn({ max: WIDTH }) }, () => {
      Text(query ? stringResource("found_for", query) : stringResource("page_title"), {
        as: "h1", style: Type.page, modifier: Modifier.padding({ horizontal: 16, top: 16, bottom: query ? 4 : 16 }),
      });
      if (!query) return;
      NavigationTabs({
        label: stringResource("filters"), variant: "primary", modifier: Modifier.css({ "border-bottom": "0" }),
        tabs: SEARCH_TYPES.map((id) => ({ href: searchPath(query, id), label: stringResource(`type_${id}`), selected: id === type })),
      });
    });
  });
  CenterColumn(content, WIDTH);
};

/** A few words to begin with, for people who only want to look around. */
export const NoQuery = () => {
  const router = LocalRouter.current;
  Column({ modifier: Modifier.fillMaxWidth(), horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(8) }, () => {
    EmptyState({ icon: "search", title: stringResource("no_query_title"), body: stringResource("no_query_body") });
    ChipGroup({ label: stringResource("ideas"), modifier: Modifier.css({ "justify-content": "center" }) }, () => {
      for (const interest of INTERESTS) {
        const word = interestString(`interest_${interest}`);
        key(interest, () => SuggestionChip({ label: word, onClick: () => router.navigate(router.href(searchPath(word, "all"))) }));
      }
    });
  });
};

export const SearchResultsView = (vm: SearchViewModel, type: SearchType) => {
  if (type === "all") Overview(vm);
  else if (type === "people") AllOf(vm, "people", vm.people, 0, (person) => PersonRow(person));
  else if (type === "groups") AllOf(vm, "groups", vm.groups, GROUP_GAP, (group) => GroupRow(group));
  else FoundPosts({ source: vm.posts, emptyTitle: stringResource("nothing_title", vm.query) });
};

const NothingFound = (query: string) => EmptyState({ icon: "search", title: stringResource("nothing_title", query), body: stringResource("nothing_body") });

/** The first few of every kind. */
const Overview = (vm: SearchViewModel) => {
  UiStateContent({
    state: vm.overview.value, loading: () => Card(() => RowSkeletons(5)), failed: () => ErrorNotice(vm.load),
    isEmpty: ({ people, groups, posts }) => !people.items.length && !groups.items.length && !posts.items.length,
    empty: () => NothingFound(vm.query), labels: { empty: stringResource("nothing_title", vm.query), loaded: stringResource("found_for", vm.query) },
  }, ({ people, groups, posts }) => {
    Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(16) }, () => {
      if (people.items.length) FirstOf(vm.query, "people", people, 0, (person) => PersonRow(person));
      if (groups.items.length) FirstOf(vm.query, "groups", groups, GROUP_GAP, (group) => GroupRow(group));
      if (posts.items.length) {
        Text(stringResource("type_posts"), { as: "h2", style: Type.section });
        FoundPosts({ source: vm.posts, emptyTitle: stringResource("nothing_title", vm.query) });
      }
    });
  });
};

const FirstOf = <T extends { id: number }>(query: string, type: "people" | "groups", page: Page<T>, gap: number, row: (item: T) => void) => {
  Card(() => {
    Text(stringResource(`type_${type}`), { as: "h2", style: Type.section });
    Column({ as: "ul", modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(gap) }, () => {
      for (const item of page.items) key(item.id, () => Element("li", { modifier: Modifier.fillMaxWidth() }, () => row(item)));
    });
    if (page.nextCursor) SeeAll(query, type);
  });
};

/** Without anything in it, only the words about that show and not the card around them. */
const bare = Modifier.background("transparent").shadow("none").padding(0);

const AllOf = <T>(vm: SearchViewModel, type: "people" | "groups", pager: Pager<T>, gap: number, row: (item: T) => void) => {
  Card(() => {
    if (!pager.isEmpty) Text(stringResource(`type_${type}`), { as: "h2", style: Type.section });
    PagedItems({ pager, label: stringResource(`type_${type}`), gap, loading: () => RowSkeletons(5), empty: () => NothingFound(vm.query) }, row);
  }, pager.isEmpty ? bare : Modifier);
};

const SeeAll = (query: string, type: "people" | "groups") => {
  LinkButton({
    href: searchPath(query, type), variant: "tonal", size: "small", contentDescription: `${common("see_all")}: ${stringResource(`type_${type}`)}`,
    modifier: Modifier.fillMaxWidth().background(Colors.secondaryContainer).color(Colors.onSecondaryContainer),
  }, () => Text(common("see_all")));
};
