import { Alignment, Column, DisposableEffect, LocalRouter, Modifier, remember } from "compose-typescript";
import { Colors, PullToRefreshBox, Skeleton, SkeletonAvatar, SkeletonText, UiStateContent } from "compose-typescript/ui";
import { stringResource as common } from "../../resources/common/strings.ts";
import { stringResource } from "../../resources/people/strings.ts";
import { CenterColumn } from "../shared/columns.ts";
import { EmptyState, ErrorNotice, PostSkeletons } from "../shared/states.ts";
import { messages } from "../shell/locals.ts";
import { EditProfileDialog, PhotoAlbums } from "./parts.ts";
import { rememberRefreshLabels } from "./people-texts.ts";
import { PROFILE_WIDTH, ProfileHeader } from "./profile-header.ts";
import { AboutTab, FriendsTab, PostsTab } from "./profile-tabs.ts";
import type { OpenProfile, ProfileTab, ProfileViewModel } from "./profile-view-model.ts";
import { TitleOf } from "../shared/page-title.ts";

export const ProfileScreen = (vm: ProfileViewModel, tab: ProfileTab) => {
  const state = vm.state.value;
  const failed = common("load_failed");
  const refresh = async () => {
    if (!(await vm.refresh(tab))) messages.show(failed);
  };
  DisposableEffect(vm, () => {
    vm.shown();
    // The ViewModel stays for the back button, but a form that was left does not.
    return () => vm.stopEditing();
  });

  PullToRefreshBox({
    isRefreshing: vm.isRefreshing.value, onRefresh: () => void refresh(), labels: rememberRefreshLabels(), enabled: state.status === "success",
  }, () => {
    UiStateContent({
      state, loading: ProfileSkeleton, failed: () => ErrorNotice(vm.load),
      empty: () => UnknownPerson(vm.username), labels: { empty: stringResource("unknown_title") },
    }, (open) => {
      if (open) OpenedProfile(vm, open, tab);
    });
  });
  Editor(vm);
};

/** Stays once it was open, so it can also close with an animation. */
const Editor = (vm: ProfileViewModel) => {
  const editor = vm.editor.value;
  const seen = remember(() => ({ wasOpen: false }));
  seen.wasOpen ||= editor !== null;
  if (seen.wasOpen) EditProfileDialog(editor, () => vm.stopEditing());
};

const OpenedProfile = (vm: ProfileViewModel, open: OpenProfile, tab: ProfileTab) => {
  TitleOf(open.profile.name);
  ProfileHeader(vm, open.profile, tab);
  CenterColumn(() => {
    if (tab === "posts") PostsTab(vm, open);
    else if (tab === "about") AboutTab(vm, open);
    else if (tab === "friends") FriendsTab(vm, open);
    else PhotoAlbums(vm.photoSource);
  }, PROFILE_WIDTH);
};

const UnknownPerson = (username: string) => {
  const router = LocalRouter.current;
  CenterColumn(() => EmptyState({
    as: "h1", icon: "friends", title: stringResource("unknown_title"), body: stringResource("unknown_body", username),
    action: { label: stringResource("unknown_action"), onClick: () => router.navigate(router.href("/friends?tab=suggestions")) },
  }));
};

const ProfileSkeleton = () => {
  Column({
    modifier: Modifier.fillMaxWidth().background(Colors.surface).padding({ bottom: 24 }).attr("role", "status").semantics(common("loading")),
    horizontalAlignment: Alignment.CenterHorizontally,
  }, () => {
    Skeleton({ height: "auto", modifier: Modifier.widthIn({ max: PROFILE_WIDTH }).aspectRatio(1200 / 450).heightIn({ min: 160 }) });
    SkeletonAvatar({ size: 168, modifier: Modifier.margin({ top: -84 }).css({ border: `4px solid ${Colors.surface}` }) });
    SkeletonText({ lines: 1, modifier: Modifier.width(220).margin({ top: 16 }) });
  });
  CenterColumn(() => PostSkeletons(), 680);
};
