import { Arrangement, Column, Icon, LocalRouter, Modifier, rememberLocale } from "compose-typescript";
import { LinkButton, PullToRefreshBox, Text } from "compose-typescript/ui";
import type { FriendRequest } from "rukun-contract";
import { stringResource } from "../../resources/people/strings.ts";
import { Card } from "../shared/card.ts";
import { SidebarPage } from "../shared/columns.ts";
import { Icons } from "../shared/icons.ts";
import { PagedItems } from "../shared/paged-items.ts";
import { EmptyState } from "../shared/states.ts";
import { rememberTimeAgo } from "../shared/time.ts";
import { Type } from "../theme/theme.ts";
import type { FriendSection, FriendsViewModel } from "./friends-view-model.ts";
import { SearchablePeople } from "./parts.ts";
import { rememberRefreshLabels } from "./people-texts.ts";
import { PersonTile, TILE_COLUMNS, TILE_GAP, TileSkeletons } from "./person-tile.ts";
import { SectionMenu } from "./section-menu.ts";

/** `waitingCount` is the same number as on the badge in the header. The list may hold only the first page of them. */
export const FriendsScreen = (vm: FriendsViewModel, section: FriendSection, waitingCount: number) => {
  PullToRefreshBox({ isRefreshing: vm.isRefreshing(section), onRefresh: () => vm.refresh(section), labels: rememberRefreshLabels() }, () => {
    Sections(vm, section, waitingCount);
  });
};

const Sections = (vm: FriendsViewModel, section: FriendSection, waitingCount: number) => {
  SidebarPage(() => {
    Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(12) }, () => {
      Text(stringResource("friends_title"), { as: "h1", style: Type.page, modifier: Modifier.padding({ horizontal: 8 }) });
      SectionMenu({
        label: stringResource("friends_title"), selected: section,
        sections: [
          { id: "requests", href: "/friends?tab=requests", label: stringResource("section_requests"), icon: Icons.bell, count: waitingCount },
          { id: "suggestions", href: "/friends?tab=suggestions", label: stringResource("section_suggestions"), icon: Icons.plus },
          { id: "all", href: "/friends?tab=all", label: stringResource("section_all"), icon: Icons.friends, onIntent: SearchablePeople.preload },
        ],
      });
      LinkButton({ href: "/friends/code", variant: "tonal", size: "small", leadingIcon: () => Icon(Icons.qr, { size: 18 }), modifier: Modifier.fillMaxWidth() }, () => Text(stringResource("add_by_code")));
    });
  }, () => {
    Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(16) }, () => {
      Text(stringResource(`section_${section}`), { as: "h2", style: Type.section });
      if (section === "requests") Requests(vm);
      else if (section === "suggestions") Suggestions(vm);
      else Card(() => SearchablePeople(vm.friends, stringResource("friends_empty_self")));
    });
  });
};

const Requests = (vm: FriendsViewModel) => {
  const router = LocalRouter.current;
  PagedItems({
    pager: vm.requests, label: stringResource("section_requests"), columns: TILE_COLUMNS, gap: TILE_GAP, loading: () => TileSkeletons(4),
    empty: () => EmptyState({
      icon: "friends", title: stringResource("requests_empty"), body: stringResource("requests_empty_body"),
      action: { label: stringResource("section_suggestions"), onClick: () => router.navigate(router.href("/friends?tab=suggestions")) },
    }),
  }, (request) => RequestTile(vm, request));
};

const RequestTile = (vm: FriendsViewModel, { person, sentAt }: FriendRequest) => {
  const relationship = vm.relationshipWith(person);
  const sent = rememberTimeAgo(sentAt, rememberLocale());
  const note = relationship === "friends" ? stringResource("request_accepted")
    : relationship === "request_received" ? sent
    : stringResource("request_removed");
  PersonTile(person, note);
};

const Suggestions = (vm: FriendsViewModel) => {
  PagedItems({
    pager: vm.suggestions, label: stringResource("section_suggestions"), columns: TILE_COLUMNS, gap: TILE_GAP, loading: () => TileSkeletons(),
    empty: () => EmptyState({ icon: "friends", title: stringResource("suggestions_empty"), body: stringResource("suggestions_empty_body") }),
  }, (person) => PersonTile(person));
};
