import { Alignment, Arrangement, Column, Link, Modifier, Row, rememberLocale } from "compose-typescript";
import { Colors, RichText, Text } from "compose-typescript/ui";
import { stringResource } from "../../../resources/posts/strings.ts";
import { AvatarLink, PersonLink } from "../../shared/avatar.ts";
import { formatDateTime, rememberTimeAgo } from "../../shared/time.ts";
import { Type } from "../../theme/theme.ts";
import { AudienceIcon } from "../shared/audience.ts";
import type { PostContent } from "../store/post-entry.ts";

const quietLink = Modifier.color("inherit").css({ "text-decoration": "none" }).hover((m) => m.css({ "text-decoration": "underline" }));

/** Who posted, how they feel, where, when, and for whom. */
export const PostHeader = (post: PostContent, avatarSize = 40) => {
  Row({ modifier: Modifier.weight(1).css({ gap: "10px" }), verticalAlignment: Alignment.CenterVertically }, () => {
    AvatarLink(post.author, { size: avatarSize, showOnline: true });
    Column({ modifier: Modifier.weight(1), verticalArrangement: Arrangement.spacedBy(2) }, () => {
      const { group } = post;
      if (group) {
        Link({ href: `/groups/${group.slug}`, modifier: quietLink.css({ "overflow-wrap": "anywhere" }) }, () => Text(group.name, { style: Type.strong }));
      }
      RichText({ as: "p", style: Type.body }, () => {
        PersonLink(post.author);
        if (post.feeling) {
          Text(` ${stringResource("post_feeling")} `);
          Text(stringResource(`feeling_${post.feeling}`), { style: Type.strong });
        }
        if (post.location) {
          Text(` ${stringResource("post_location")} `);
          Text(post.location, { style: Type.strong });
        }
      });
      PostTime(post);
    });
  });
};

const PostTime = (post: PostContent) => {
  const locale = rememberLocale();
  Row({ modifier: Modifier.color(Colors.muted).css({ gap: "5px" }), verticalAlignment: Alignment.CenterVertically }, () => {
    Link({ href: `/posts/${post.id}`, modifier: quietLink.attr("title", formatDateTime(post.createdAt, locale)) }, () => {
      Text(rememberTimeAgo(post.createdAt, locale), { as: "time", style: Type.small, modifier: Modifier.attr("datetime", post.createdAt) });
    });
    if (post.editedAt) Text(`· ${stringResource("post_edited")}`, { style: Type.small });
    Text("·", { style: Type.small, modifier: Modifier.attr("aria-hidden", "true") });
    AudienceIcon(post.group ? "group" : post.audience);
  });
};
