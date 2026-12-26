import { Alignment, Element, Icon, Link, Modifier, Row, key, type Content } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import { stringResource } from "../../../resources/posts/strings.ts";
import { Avatar } from "../../shared/avatar.ts";
import { Icons } from "../../shared/icons.ts";
import { rememberMe } from "../../shell/locals.ts";
import { Tones, Type } from "../../theme/theme.ts";

const PLACES = [
  { href: "/friends", label: "nav_friends", icon: Icons.friends },
  { href: "/groups", label: "nav_groups", icon: Icons.groups },
  { href: "/marketplace", label: "nav_marketplace", icon: Icons.store },
  { href: "/events", label: "nav_events", icon: Icons.calendar },
  { href: "/saved", label: "nav_saved", icon: Icons.bookmark },
] as const;

export const Shortcuts = () => {
  const me = rememberMe();
  Element("nav", { attrs: { "aria-label": stringResource("nav_label") } }, () => {
    Element("ul", {}, () => {
      ShortcutRow(`/${me.username}`, me.name, () => Avatar(me, { size: 36 }));
      for (const { href, label, icon } of PLACES) {
        key(href, () => ShortcutRow(href, stringResource(label), () => {
          Row({ modifier: Modifier.size(36).color(Colors.primary), horizontalArrangement: { justify: "center" }, verticalAlignment: Alignment.CenterVertically }, () =>
            Icon(icon, { size: 26 }));
        }));
      }
    });
  });
};

const ShortcutRow = (href: string, label: string, picture: Content) => {
  Element("li", {}, () => {
    Link({
      href,
      modifier: Modifier.css({ display: "flex", "align-items": "center", gap: "12px", "text-decoration": "none" }).color(Colors.onSurface)
        .padding(8).borderRadius(8).hover((m) => m.background(Tones.hover)),
    }, () => {
      picture();
      Text(label, { style: Type.strong });
    });
  });
};
