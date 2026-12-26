import { Alignment, Arrangement, Box, Column, Element, Icon, Image, Link, Row } from "compose-typescript";
import { Colors, LinkButton, NavigationTabs, Text } from "compose-typescript/ui";
import type { Profile } from "rukun-contract";
import { stringResource } from "../../resources/people/strings.ts";
import { openChatWith } from "../messages/seams.ts";
import { Avatar } from "../shared/avatar.ts";
import { ActionButton } from "../shared/buttons.ts";
import { Icons } from "../shared/icons.ts";
import { Modifier } from "../theme/modifier.ts";
import { Tones, Type } from "../theme/theme.ts";
import { EditButton } from "./edit-button.ts";
import { FriendButton } from "./friend-button.ts";
import { MutualFriends } from "./mutual-friends.ts";
import { rememberFriendCountText } from "./people-texts.ts";
import { PROFILE_TABS, type ProfileTab, type ProfileViewModel } from "./profile-view-model.ts";

export const PROFILE_WIDTH = 1095;

export const profileTabPath = (username: string, tab: ProfileTab): string => (tab === "posts" ? `/${username}` : `/${username}?tab=${tab}`);

/** Cover, picture, name, actions, and tabs on one white surface across the page. */
export const ProfileHeader = (vm: ProfileViewModel, profile: Profile, tab: ProfileTab) => {
  Column({
    as: "header",
    modifier: Modifier.fillMaxWidth().background(Colors.surface).shadow(Tones.shadow),
    horizontalAlignment: Alignment.CenterHorizontally,
  }, () => {
    Column({ modifier: Modifier.fillMaxWidth().widthIn({ max: PROFILE_WIDTH }) }, () => {
      Image({
        src: profile.coverUrl, contentDescription: "", width: 1200, height: 450, contentScale: "cover", priority: true,
        modifier: Modifier.fillMaxWidth().height("auto").aspectRatio(1200 / 450).heightIn({ min: 160 }).borderRadius("0 0 8px 8px").background(Colors.surfaceVariant),
      });
      Element("div", {
        modifier: Modifier.fillMaxWidth().padding({ horizontal: 16, bottom: 16 })
          .css({ display: "flex", "flex-direction": "column", "align-items": "center", "text-align": "center", gap: "12px" })
          .md((m) => m.css({ "flex-direction": "row", "align-items": "flex-end", "text-align": "start", gap: "16px" }).padding({ horizontal: 32 })),
      }, () => {
        ProfilePicture(profile);
        ProfileTitle(vm, profile);
        ProfileActions(vm, profile);
      });
      ProfileTabs(profile.username, tab);
    });
  });
};

const ProfilePicture = (profile: Profile) => {
  Box({
    modifier: Modifier.position("relative").background(Colors.surface).borderRadius("50%").padding(4)
      .margin({ top: -88 }).css({ "flex-shrink": "0" }).md((m) => m.margin({ top: -32 })),
  }, () => Avatar(profile, { size: 168 }));
};

const ProfileTitle = (vm: ProfileViewModel, profile: Profile) => {
  Column({
    modifier: Modifier.css({ "min-width": "0", "align-items": "center" }).md((m) => m.css({ flex: "1 1 0", "align-items": "flex-start" }).padding({ top: 16 })),
    verticalArrangement: Arrangement.spacedBy(4),
  }, () => {
    Text(profile.name, { as: "h1", style: Type.page, fontSize: "clamp(1.625rem, 5vw, 2rem)" });
    Link({
      href: profileTabPath(profile.username, "friends"),
      modifier: Modifier.titleLink().color(Colors.muted),
    }, () => Text(rememberFriendCountText(vm.friendCount(profile)), { style: Type.strong }));
    MutualFriends(profile, 28);
  });
};

const ProfileActions = (vm: ProfileViewModel, profile: Profile) => {
  Row({ wrap: true, horizontalArrangement: Arrangement.spacedBy(8, Arrangement.Center) }, () => {
    if (vm.relationshipWith(profile) === "self") {
      EditButton(vm, profile, { label: stringResource("edit_title"), icon: Icons.edit });
      LinkButton({ href: "/friends/code", variant: "tonal", size: "small", leadingIcon: () => Icon(Icons.qr, { size: 18 }) }, () => Text(stringResource("own_code")));
      return;
    }
    FriendButton(profile, { menuAlign: "start" });
    ActionButton({ label: stringResource("message"), icon: Icons.chat, onClick: () => openChatWith(profile.id) });
  });
};

const ProfileTabs = (username: string, selected: ProfileTab) => {
  NavigationTabs({
    label: stringResource("profile_sections"), variant: "primary",
    tabs: PROFILE_TABS.map((tab) => ({ href: profileTabPath(username, tab), label: stringResource(`tab_${tab}`), selected: tab === selected })),
    modifier: Modifier.css({ "border-top": `1px solid ${Colors.outline}`, "border-bottom": "0" }).padding({ horizontal: 8 }),
  });
};
