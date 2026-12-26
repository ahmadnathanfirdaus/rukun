import { Alignment, Arrangement, Column, Element, Modifier, Row, key, lazyComposable } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import { GROUP_CATEGORIES } from "../../../domain/communities/groups/group.ts";
import { stringResource } from "../../../resources/communities/groups/strings.ts";
import { ActionButton } from "../../shared/buttons.ts";
import { SidebarPage } from "../../shared/columns.ts";
import { Icons } from "../../shared/icons.ts";
import { PagedItems } from "../../shared/paged-items.ts";
import { EmptyState, ErrorNotice, RowSkeletons } from "../../shared/states.ts";
import { Type } from "../../theme/theme.ts";
import { CardPlaceholders } from "../card-placeholders.ts";
import { DialogMissing, OnceOpened, preloadOnIntent } from "../../shared/on-demand.ts";
import { SideColumn, SideLink, SideList } from "../side-menu.ts";
import { GroupCard, GroupCardSkeleton } from "./group-card.ts";
import { GroupLink } from "./group-link.ts";
import type { GroupsViewModel } from "./groups-view-model.ts";

const CreateGroupDialog = lazyComposable(() => import("./create-group-dialog.ts").then((m) => m.CreateGroupDialog), { error: DialogMissing });

export const GroupsScreen = (vm: GroupsViewModel, category: string | null) => {
  SidebarPage(() => GroupsSidebar(vm, category), () => DiscoverGroups(vm));
  OnceOpened(vm.creating.value, () => CreateGroupDialog(vm));
};

const GroupsSidebar = (vm: GroupsViewModel, category: string | null) => {
  SideColumn(stringResource("groups_title"), () => {
    ActionButton({
      label: stringResource("groups_create"), icon: Icons.plus, tone: "soft", onClick: () => vm.startCreating(),
      modifier: Modifier.fillMaxWidth().then(preloadOnIntent(CreateGroupDialog)),
    });
    Text(stringResource("groups_categories"), { as: "h2", style: Type.title });
    SideList(stringResource("groups_categories"), () => {
      SideLink({ href: "/groups?category=all", label: stringResource("groups_category_all"), selected: !category });
      for (const c of GROUP_CATEGORIES) {
        key(c, () => SideLink({ href: `/groups?category=${c}`, label: stringResource(`group_category_${c}`), selected: c === category }));
      }
    });
    Text(stringResource("groups_yours"), { as: "h2", style: Type.title });
    OwnGroups(vm);
  });
};

const OwnGroups = (vm: GroupsViewModel) => {
  const { mine } = vm;
  const groups = mine.items;
  // A group that was just joined shows up even while the rest is on its way.
  if (!mine.hasLoaded && !groups.length) return mine.error ? ErrorNotice(mine.retry) : RowSkeletons(3);
  if (!groups.length) return Text(stringResource("groups_yours_empty"), { as: "p", style: Type.body, color: Colors.muted });
  SideList(stringResource("groups_yours"), () => {
    for (const group of groups) {
      key(group.id, () => Element("li", { modifier: Modifier.css({ "flex-shrink": "0" }).widthIn({ max: 260 }).lg((m) => m.css({ "max-width": "none" })) }, () => GroupLink(group)));
    }
  });
  if (mine.hasMore) MoreOwnGroups(vm);
};

const MoreOwnGroups = (vm: GroupsViewModel) => {
  const { mine } = vm;
  ActionButton({
    label: stringResource("groups_more"), loading: mine.appendState.status === "loading",
    onClick: () => (mine.appendState.status === "error" ? mine.retry() : mine.loadMore()),
    modifier: Modifier.fillMaxWidth(),
  });
};

const COLUMNS = { base: 1, sm: 2, xl: 3 };
const GAP = 16;

const DiscoverGroups = (vm: GroupsViewModel) => {
  const { category, groups } = vm.discover.value;
  Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(16) }, () => {
    Row({ modifier: Modifier.fillMaxWidth(), verticalAlignment: Alignment.CenterVertically }, () => {
      Text(stringResource("groups_discover"), { as: "h2", style: Type.section });
    });
    // Another category starts empty, instead of keeping the old cards for a moment.
    key(category ?? "all", () => PagedItems({
      pager: groups, label: stringResource("groups_discover"), columns: COLUMNS, gap: GAP,
      loading: () => CardPlaceholders({ columns: COLUMNS, gap: GAP }, GroupCardSkeleton),
      empty: () => EmptyState({
        title: stringResource("groups_empty"), body: stringResource("groups_empty_body"), icon: "groups",
        action: { label: stringResource("groups_create"), onClick: () => vm.startCreating() },
      }),
    }, (group) => GroupCard(group, { onJoin: () => vm.join(group), onLeave: () => vm.leave(group) })));
  });
};
