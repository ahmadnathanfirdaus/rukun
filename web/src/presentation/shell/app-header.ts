import { Alignment, Arrangement, Element, Icon, Link, Modifier, Row, key, rememberIsCurrentPath, visibleIn, type ModifierChain } from "compose-typescript";
import { Colors, NavigationBarItem, TopAppBar } from "compose-typescript/ui";
import type { Me } from "rukun-contract";
import { unreadCounts } from "../../di/notifications.ts";
import { stringResource } from "../../resources/shell/strings.ts";
import { MessagesMenu } from "../messages/seams.ts";
import { NotificationsMenu } from "../notifications/seams.ts";
import { UnreadCount } from "../notifications/unread-marks.ts";
import { SearchBox } from "../search/seams.ts";
import { Icons } from "../shared/icons.ts";
import { Tones } from "../theme/theme.ts";
import { AccountMenu } from "./account-menu.ts";
import { LogoMark } from "./logo.ts";

const TABS = [
  { href: "/", label: "nav_home", icon: Icons.home },
  { href: "/friends", label: "nav_friends", icon: Icons.friends },
  { href: "/marketplace", label: "nav_marketplace", icon: Icons.store },
  { href: "/groups", label: "nav_groups", icon: Icons.groups },
  { href: "/events", label: "nav_events", icon: Icons.calendar },
] as const;

export const AppHeader = (me: Me) => {
  TopAppBar({
    variant: "centerAligned", scrolledColor: Colors.surface, modifier: Modifier.css({ "box-shadow": Tones.shadow }),
    navigationIcon: () => {
      Link({ href: "/", contentDescription: "Rukun", modifier: Modifier.css({ display: "flex", "flex-shrink": "0", "margin-inline-end": "4px" }) }, () => LogoMark(40));
      SearchBox();
    },
    title: () => MainTabs(Modifier.css({ height: "var(--k-top-bar-height)" }).then(visibleIn({ from: "lg" })), Modifier.width("clamp(84px, 8vw, 112px)")),
    actions: () => Row({ verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(8) }, () => {
      MessagesMenu();
      NotificationsMenu();
      AccountMenu(me);
    }),
  });
};

/** Along the bottom edge on phones and tablets, instead of in the header. */
export const BottomTabs = () => MainTabs(
  Modifier.fillMaxWidth().css({ height: "calc(var(--k-bottom-bar-height) + env(safe-area-inset-bottom))", "border-top": `1px solid ${Colors.outline}` })
    .padding({ bottom: "env(safe-area-inset-bottom)" }).background(Colors.surface).then(visibleIn({ until: "lg" })),
  Modifier.widthIn({ max: "none" }),
);

const MainTabs = (look: ModifierChain, item: ModifierChain) => {
  const requests = unreadCounts.current.value.friendRequests;
  Element("nav", { modifier: look.semantics(stringResource("nav_main")) }, () => {
    for (const tab of TABS) {
      const count = tab.href === "/friends" ? requests : 0;
      key(tab.href, () => {
        const selected = rememberIsCurrentPath(tab.href);
        NavigationBarItem({
          href: tab.href, selected, label: stringResource(tab.label), labelVisibility: "never",
          contentDescription: count ? stringResource("nav_friends_requests", count) : stringResource(tab.label),
          icon: () => Icon(tab.icon, { size: 26 }),
          selectedColor: Colors.primary, indicatorColor: "transparent",
          badge: count ? () => UnreadCount(count) : undefined,
          // Room instead of a transparent border, which forced colors would show on every tab.
          modifier: item.padding({ top: 3, bottom: selected ? 0 : 3 }).css({ "border-bottom": selected ? `3px solid ${Colors.primary}` : "0" }),
        });
      });
    }
  });
};
