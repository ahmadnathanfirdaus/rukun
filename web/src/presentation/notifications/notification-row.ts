import { Alignment, Arrangement, Box, Column, Icon, Link, Modifier, rememberLocale, type MutableState } from "compose-typescript";
import { Colors, RichText, Text } from "compose-typescript/ui";
import type { Notification } from "rukun-contract";
import { stringResource } from "../../resources/notifications/strings.ts";
import { Avatar } from "../shared/avatar.ts";
import { Icons } from "../shared/icons.ts";
import { rememberTimeAgo } from "../shared/time.ts";
import { Tones, Type } from "../theme/theme.ts";
import { popupRow } from "./header-popup.ts";
import { HiddenText } from "../shared/hidden-text.ts";
import type { NotificationStore } from "./notification-store.ts";
import { notificationText, splitAtName } from "./notification-text.ts";
import { UnreadDot } from "./unread-marks.ts";

const iconOf = (n: Notification): { icon: string | string[]; color: string } => {
  switch (n.kind) {
    case "friend_request":
    case "friend_accepted": return { icon: Icons.friends, color: Colors.primary };
    case "post_reaction":
    case "comment_reaction":
      if (n.reaction === "love" || n.reaction === "care") return { icon: Icons.heart, color: Tones.badge };
      return { icon: n.reaction === "like" ? Icons.like : Icons.smile, color: Colors.primary };
    case "post_comment":
    case "comment_reply": return { icon: Icons.comment, color: Colors.success };
    case "post_share": return { icon: Icons.share, color: Colors.primary };
    case "group_post": return { icon: Icons.groups, color: Colors.primary };
    case "event_invite":
    case "event_cancelled": return { icon: Icons.calendar, color: Tones.badge };
    case "offer_received":
    case "offer_accepted":
    case "offer_done": return { icon: Icons.tag, color: Colors.success };
    case "offer_declined": return { icon: Icons.tag, color: Tones.badge };
    case "birthday": return { icon: Icons.heart, color: Colors.success };
  }
};

export interface NotificationRowProps {
  notification: Notification;
  store: NotificationStore;
  /** Closed when the row is followed. */
  popup?: MutableState<boolean>;
}
export const NotificationRow = ({ notification: n, store, popup }: NotificationRowProps) => {
  const locale = rememberLocale();
  const [before, name, after] = splitAtName(notificationText(locale, n), n.actor.name);
  Link({
    href: n.href,
    onClick: () => {
      store.read(n);
      if (popup) popup.value = false;
    },
    modifier: popupRow.position("relative").fillMaxWidth().css({ display: "flex", "align-items": "center", gap: "12px", "text-decoration": "none" })
      .color(Colors.onSurface).padding(8).borderRadius(8).hover((m) => m.background(Tones.hover)).focus((m) => m.css({ "outline-offset": "-2px" })),
  }, () => {
    KindAvatar(n);
    Column({ modifier: Modifier.weight(1), verticalArrangement: Arrangement.spacedBy(2) }, () => {
      RichText({ as: "span", style: Type.body, maxLines: 3 }, () => {
        if (before) Text(before);
        if (name) Text(name, { as: "strong", fontWeight: 600 });
        Text(after);
      });
      Text(rememberTimeAgo(n.createdAt, locale), {
        as: "time", style: Type.small, color: n.isRead ? Colors.muted : Colors.primary, fontWeight: n.isRead ? 400 : 600,
        modifier: Modifier.attr("datetime", n.createdAt),
      });
    });
    if (!n.isRead) {
      HiddenText(stringResource("unread"));
      UnreadDot();
    }
  });
};

const KindAvatar = (n: Notification) => {
  const { icon, color } = iconOf(n);
  Box({ modifier: Modifier.position("relative").css({ "flex-shrink": "0" }) }, () => {
    Avatar(n.actor, { size: 56 });
    Box({
      contentAlignment: Alignment.Center,
      modifier: Modifier.position("absolute", { right: -4, bottom: -2 }).size(28).borderRadius("50%").background(color).color(Colors.surface)
        .border(2, Colors.surface),
    }, () => Icon(icon, { size: 14, strokeWidth: 2.5 }));
  });
};
