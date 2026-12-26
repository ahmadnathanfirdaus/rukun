import {
  Alignment, Arrangement, Column, Element, Grid, Image, Link, Modifier, Row, key, type Content, type Pager,
} from "compose-typescript";
import { Colors, Skeleton, Text } from "compose-typescript/ui";
import type { PersonCard, Photo, Profile } from "rukun-contract";
import { stringResource as common } from "../../resources/common/strings.ts";
import { stringResource } from "../../resources/people/strings.ts";
import { Card } from "../shared/card.ts";
import { Icons } from "../shared/icons.ts";
import { PagedItems } from "../shared/paged-items.ts";
import { EmptyState } from "../shared/states.ts";
import { Type } from "../theme/theme.ts";
import { EditButton } from "./edit-button.ts";
import { ProfileFeed, SearchablePeople } from "./parts.ts";
import { rememberFriendCountText } from "./people-texts.ts";
import { AboutDetails, IntroDetails } from "./profile-details.ts";
import { profileTabPath } from "./profile-header.ts";
import type { OpenProfile, ProfileTab, ProfileViewModel } from "./profile-view-model.ts";

const PREVIEW_COUNT = 9;

export const PostsTab = (vm: ProfileViewModel, open: OpenProfile) => {
  const { profile, friends, photos } = open;
  const isSelf = vm.relationshipWith(profile) === "self";
  Grid({ columns: { base: 1, lg: "minmax(0, 2fr) minmax(0, 3fr)" }, gap: 16, modifier: Modifier.css({ "align-items": "start" }) }, () => {
    Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(16) }, () => {
      IntroCard(vm, profile, isSelf);
      PhotosPreview(profile.username, photos);
      FriendsPreview(profile.username, vm.friendCount(profile), friends.all);
    });
    Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(16) }, () => {
      key(vm.postsVersion.value, () => {
        ProfileFeed({ source: vm.posts, composer: isSelf ? {} : undefined, emptyTitle: stringResource(isSelf ? "posts_empty_self" : "posts_empty", profile.name) });
      });
    });
  });
};

const IntroCard = (vm: ProfileViewModel, profile: Profile, isSelf: boolean) => {
  Card(() => {
    Text(stringResource("intro"), { as: "h2", style: Type.section });
    if (profile.bio) Text(profile.bio, { as: "p", style: Type.body, textAlign: "center", modifier: Modifier.fillMaxWidth().css({ "white-space": "pre-line" }) });
    IntroDetails(profile);
    if (isSelf) EditButton(vm, profile, { label: stringResource("edit_details"), modifier: Modifier.fillMaxWidth() });
  });
};

/** Only next to the posts on wide screens; phones have the tabs for this. */
const PreviewCard = (p: { title: string; note?: string; username: string; tab: ProfileTab }, content: Content) => {
  Card(() => {
    Row({ modifier: Modifier.fillMaxWidth(), verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.SpaceBetween }, () => {
      Text(p.title, { as: "h2", style: Type.section });
      Link({
        href: profileTabPath(p.username, p.tab), contentDescription: stringResource("action_for", common("see_all"), p.title),
        modifier: Modifier.css({ "text-decoration": "none" }).hover((m) => m.css({ "text-decoration": "underline" })),
      }, () => Text(common("see_all"), { style: Type.body }));
    });
    if (p.note) Text(p.note, { style: Type.body, color: Colors.muted });
    content();
  }, Modifier.css({ display: "none" }).lg((m) => m.css({ display: "flex" })));
};

const PhotosPreview = (username: string, photos: Pager<Photo>) => {
  const shown = photos.items.slice(0, PREVIEW_COUNT);
  if (!shown.length) return;
  PreviewCard({ title: stringResource("tab_photos"), username, tab: "photos" }, () => {
    Grid({ columns: 3, gap: 4, modifier: Modifier.borderRadius(8).clip() }, () => {
      for (const photo of shown) key(photo.id, () => PhotoLink(photo));
    });
  });
};

const FriendsPreview = (username: string, count: number, friends: Pager<PersonCard>) => {
  const shown = friends.items.slice(0, PREVIEW_COUNT);
  if (!shown.length) return;
  PreviewCard({ title: stringResource("tab_friends"), note: rememberFriendCountText(count), username, tab: "friends" }, () => {
    Grid({ as: "ul", columns: 3, gap: 12 }, () => {
      for (const friend of shown) {
        key(friend.id, () => Element("li", {}, () => {
          Link({
            href: `/${friend.username}`,
            modifier: Modifier.color("inherit").css({ display: "grid", gap: "4px", "text-decoration": "none" }).hover((m) => m.css({ "text-decoration": "underline" })),
          }, () => {
            Image({ src: friend.avatarUrl, contentDescription: "", width: 120, height: 120, contentScale: "cover", modifier: square.borderRadius(8) });
            Text(friend.name, { style: Type.small, fontWeight: 600, maxLines: 2 });
          });
        }));
      }
    });
  });
};

const square = Modifier.fillMaxWidth().height("auto").aspectRatio(1).background(Colors.surfaceVariant);

const PhotoLink = (photo: Photo) => {
  Link({ href: `/posts/${photo.postId}`, contentDescription: photo.alt || stringResource("photo"), modifier: Modifier.css({ display: "block" }).focus((m) => m.css({ "outline-offset": "-3px" })) }, () => {
    Image({ src: photo.url, contentDescription: "", width: 300, height: 300, contentScale: "cover", modifier: square });
  });
};

export const AboutTab = (vm: ProfileViewModel, { profile }: OpenProfile) => {
  const isSelf = vm.relationshipWith(profile) === "self";
  Card(() => {
    Text(stringResource("tab_about"), { as: "h2", style: Type.section });
    if (profile.bio) Text(profile.bio, { as: "p", style: Type.body, modifier: Modifier.css({ "white-space": "pre-line" }) });
    AboutDetails(profile, isSelf);
    if (isSelf) EditButton(vm, profile, { label: stringResource("edit_details"), icon: Icons.edit });
  });
};

export const FriendsTab = (vm: ProfileViewModel, { profile, friends }: OpenProfile) => {
  Card(() => {
    Text(stringResource("tab_friends"), { as: "h2", style: Type.section });
    SearchablePeople(friends, stringResource(vm.relationshipWith(profile) === "self" ? "friends_empty_self" : "friends_empty", profile.name));
  });
};

export const PhotosTab = ({ photos }: OpenProfile) => {
  Card(() => {
    Text(stringResource("tab_photos"), { as: "h2", style: Type.section });
    Element("div", { modifier: Modifier.fillMaxWidth().borderRadius(8).clip() }, () => {
      PagedItems({
        pager: photos, label: stringResource("tab_photos"), columns: PHOTO_COLUMNS, gap: PHOTO_GAP, loading: PhotoSkeletons,
        empty: () => EmptyState({ icon: "photo", title: stringResource("photos_empty") }),
      }, (photo) => PhotoLink(photo));
    });
  });
};

const PHOTO_COLUMNS = { base: 3, md: 5 };
const PHOTO_GAP = 6;
const PhotoSkeletons = () => Grid({ columns: PHOTO_COLUMNS, gap: PHOTO_GAP, modifier: Modifier.attr("role", "status").semantics(common("loading")) }, () => {
  for (let i = 0; i < 10; i++) key(i, () => Skeleton({ modifier: square }));
});
