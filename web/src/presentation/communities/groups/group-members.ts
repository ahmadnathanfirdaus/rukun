import { Alignment, Arrangement, Column, LaunchedEffect, LazyColumn, Modifier, Row, rememberLazyListState, rememberLocale, type Pager } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import type { Group, GroupMember } from "rukun-contract";
import { canAnswerRequests } from "../../../domain/communities/groups/group.ts";
import { stringResource } from "../../../resources/communities/groups/strings.ts";
import { AvatarLink, PersonLink } from "../../shared/avatar.ts";
import { Card } from "../../shared/card.ts";
import { RowSkeletons } from "../../shared/states.ts";
import { Type } from "../../theme/theme.ts";
import { narrowCard } from "../bands.ts";
import { formatDay } from "../dates.ts";
import { LoadWhileScrolling, MorePages, PagedContent } from "../paged.ts";
import type { GroupViewModel } from "./group-view-model.ts";
import { JoinRequests } from "./join-requests.ts";

export const GroupMembers = (vm: GroupViewModel, group: Group) => {
  const members = vm.members.value;
  LaunchedEffect(members, () => vm.loadMembers());
  if (canAnswerRequests(group)) JoinRequests(vm);
  Card(() => {
    if (!members) return;
    PagedContent({ pager: members, loading: () => RowSkeletons(6), empty: () => {} }, (people) => MemberList(members, people));
  }, narrowCard);
};

/** Admins and members under a heading of their own. They come from the server in this order. */
const MemberList = (pager: Pager<GroupMember>, people: readonly GroupMember[]) => {
  const list = rememberLazyListState();
  const admins = people.filter((m) => m.isAdmin);
  const members = people.filter((m) => !m.isAdmin);
  const row = { key: (m: GroupMember) => m.person.id, contentType: () => "person" };
  LoadWhileScrolling(pager, list);
  LazyColumn({ state: list, label: stringResource("group_tab_members"), verticalArrangement: Arrangement.spacedBy(12), estimatedItemSize: 48 }, ({ item, items }) => {
    if (admins.length) item({ key: "admins" }, () => Heading(stringResource("group_admins")));
    items(admins, row, MemberRow);
    if (members.length) item({ key: "members" }, () => Heading(stringResource("group_member_list")));
    items(members, row, MemberRow);
    if (pager.hasMore) item({ key: "more" }, () => MorePages(pager));
  });
};

const Heading = (title: string) => Text(title, { as: "h2", style: Type.title });

const MemberRow = ({ person, joinedAt }: GroupMember) => {
  const locale = rememberLocale();
  Row({ modifier: Modifier.fillMaxWidth(), verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(12) }, () => {
    AvatarLink(person, { size: 48, showOnline: true });
    Column({ modifier: Modifier.weight(1) }, () => {
      PersonLink(person);
      Text(stringResource("group_member_since", formatDay(joinedAt, locale)), { style: Type.small, color: Colors.muted });
    });
  });
};
