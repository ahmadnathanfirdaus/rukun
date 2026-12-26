import { Element, Icon, Modifier, key, rememberIsCurrentPath, visibleIn, type ModifierChain } from "compose-typescript";
import { Colors, NavigationBar, NavigationBarItem, NavigationRail, NavigationRailItem, type NavigationItemProps } from "compose-typescript/ui";
import { unreadCounts } from "../../di/notifications.ts";
import { stringResource } from "../../resources/shell/strings.ts";
import { UnreadCount } from "../notifications/unread-marks.ts";
import { MAIN_PLACES } from "./main-places.ts";

/** One item for every main page. How many friend requests wait is said in words too. */
const Items = (Item: (p: NavigationItemProps) => void, look: (isSelected: boolean) => Partial<NavigationItemProps>) => {
  const requests = unreadCounts.current.value.friendRequests;
  for (const place of MAIN_PLACES) {
    const count = place.href === "/friends" ? requests : 0;
    key(place.href, () => {
      const selected = rememberIsCurrentPath(place.href);
      const label = stringResource(place.label);
      Item({
        href: place.href, selected, label, icon: () => Icon(place.icon, { size: 26 }),
        contentDescription: count ? stringResource("nav_friends_requests", count) : label,
        badge: count ? () => UnreadCount(count) : undefined,
        ...look(selected),
      });
    });
  }
};

/** In the middle of the header, on wide screens. */
export const HeaderTabs = () => {
  Element("nav", { modifier: Modifier.css({ display: "flex", height: "var(--k-top-bar-height)" }).then(visibleIn({ from: "lg" })).semantics(stringResource("nav_main")) }, () => {
    Items(NavigationBarItem, (selected) => ({
      labelVisibility: "never", selectedColor: Colors.primary, indicatorColor: "transparent", modifier: Modifier.width("clamp(84px, 8vw, 112px)").then(underline(selected)),
    }));
  });
};

/** Along the bottom edge of phones. */
export const BottomTabs = () => {
  NavigationBar({ label: stringResource("nav_main"), modifier: Modifier.padding({ horizontal: 0, top: 0, bottom: "env(safe-area-inset-bottom)" }).then(visibleIn({ until: "md" })) }, () => {
    Items(NavigationBarItem, (selected) => ({
      labelVisibility: "never", selectedColor: Colors.primary, indicatorColor: "transparent", modifier: Modifier.widthIn({ max: "none" }).then(underline(selected)),
    }));
  });
};

/** At the side of tablets, where thumbs are and a bar at the bottom would be mostly empty. */
export const SideRail = () => {
  NavigationRail({ label: stringResource("nav_main"), modifier: visibleIn({ from: "md", until: "lg" }) }, () => {
    Items(NavigationRailItem, () => ({ selectedColor: Colors.primary }));
  });
};

/** Room instead of a transparent border, which forced colors would show on every tab. */
const underline = (isSelected: boolean): ModifierChain =>
  Modifier.padding({ top: 3, bottom: isSelected ? 0 : 3 }).css({ "border-bottom": isSelected ? `3px solid ${Colors.primary}` : "0" });
