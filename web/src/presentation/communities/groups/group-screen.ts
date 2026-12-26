import { Arrangement, Column, LaunchedEffect, Modifier, key } from "compose-typescript";
import { Badge, NavigationTabs, Skeleton } from "compose-typescript/ui";
import type { Group } from "rukun-contract";
import { canAnswerRequests, isMember } from "../../../domain/communities/groups/group.ts";
import { stringResource } from "../../../resources/communities/groups/strings.ts";
import { PostFeed } from "../../posts/post-feed.ts";
import { EmptyState, ErrorNotice, PostSkeletons } from "../../shared/states.ts";
import { GroupTheme } from "../../theme/group-theme.ts";
import { Tones } from "../../theme/theme.ts";
import { contentBand, tabBand } from "../bands.ts";
import { rememberNavigate } from "../navigation.ts";
import { AboutGroup } from "./about-group.ts";
import { GroupHeader } from "./group-header.ts";
import { GroupMembers } from "./group-members.ts";
import { LockedGroup } from "./locked-group.ts";
import type { GroupViewModel } from "./group-view-model.ts";
import { TitleOf } from "../../shared/page-title.ts";

export const GROUP_TABS = ["discussion", "about", "members"] as const;
export type GroupTab = (typeof GROUP_TABS)[number];
export const parseGroupTab = (value: string | null): GroupTab => GROUP_TABS.find((t) => t === value) ?? "discussion";

export const GroupScreen = (vm: GroupViewModel, tab: GroupTab) => {
  const state = vm.group.state.value;
  if (state.status === "loading") return GroupSkeleton();
  if (state.status === "error") return ErrorNotice(() => vm.group.refresh());
  if (!state.data) return MissingGroup();
  const group = state.data;
  GroupTheme(group.accent, () => GroupContent(vm, group, tab));
};

const GroupContent = (vm: GroupViewModel, group: Group, tab: GroupTab) => {
  const actions = { onJoin: () => vm.join(group), onLeave: () => vm.leave(group) };
  TitleOf(group.name);
  Column({ modifier: Modifier.fillMaxWidth() }, () => {
    GroupHeader(group, actions);
    GroupTabs(vm, group, tab);
    Column({ modifier: contentBand, verticalArrangement: Arrangement.spacedBy(16) }, () => {
      if (tab === "about") AboutGroup(group);
      else if (!group.canRead) LockedGroup(group, actions);
      else if (tab === "members") GroupMembers(vm, group);
      else Discussion(vm, group);
    });
  });
};

/** Admins of private groups see on every tab how many people are waiting. */
const GroupTabs = (vm: GroupViewModel, group: Group, selected: GroupTab) => {
  const requests = vm.requests.value;
  const canAnswer = canAnswerRequests(group);
  LaunchedEffect(requests, canAnswer, () => { if (canAnswer) vm.loadRequests(); });
  const state = requests?.state.value;
  const waiting = canAnswer && state?.status === "success" ? state.data.length : 0;
  NavigationTabs({
    label: stringResource("group_tabs"), modifier: tabBand,
    tabs: GROUP_TABS.map((id) => ({
      href: `/groups/${group.slug}?tab=${id}`, label: stringResource(`group_tab_${id}`), selected: id === selected,
      ...(id === "members" && waiting > 0 && {
        badge: () => Badge({ count: waiting, color: Tones.badge, contentColor: "#fff" }),
        contentDescription: stringResource("group_tab_members_waiting", waiting),
      }),
    })),
  });
};

/** The feed, with a summary of the group next to it on wide screens. */
const Discussion = (vm: GroupViewModel, group: Group) => {
  Column({ modifier: Modifier.fillMaxWidth().lg((m) => m.css({ "flex-direction": "row-reverse", "justify-content": "center" })), verticalArrangement: Arrangement.spacedBy(16) }, () => {
    Column({ modifier: Modifier.css({ display: "none" }).lg((m) => m.css({ display: "flex", flex: "0 0 340px" })) }, () => AboutGroup(group));
    Column({ modifier: Modifier.fillMaxWidth().widthIn({ max: 680 }).css({ "min-width": "0", "margin-inline": "auto" }).lg((m) => m.css({ "margin-inline": "0" })), verticalArrangement: Arrangement.spacedBy(16) }, () => {
      const canPost = isMember(group.membership);
      // PostFeed reads its composer once, so joining or leaving starts a new feed.
      key(canPost, () => PostFeed({
        source: vm.posts,
        composer: canPost ? { groupSlug: group.slug } : undefined,
        emptyTitle: stringResource("group_no_posts"),
      }));
    });
  });
};

const MissingGroup = () => {
  const navigate = rememberNavigate();
  EmptyState({
    as: "h1", title: stringResource("group_missing"), body: stringResource("group_missing_body"), icon: "groups",
    action: { label: stringResource("group_back"), onClick: () => navigate("/groups") },
  });
};

const GroupSkeleton = () => {
  Column({ modifier: contentBand, verticalArrangement: Arrangement.spacedBy(16) }, () => {
    Skeleton({ height: "min(350px, 37vw)" });
    Skeleton({ width: "min(100%, 320px)", height: 28 });
    PostSkeletons(1);
  });
};
