import { Arrangement, Column, Element, Icon, Link, Modifier, type Content } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import { Tones, Type } from "../theme/theme.ts";

/** Everything in the left column of groups, events, and the marketplace. */
export const SideColumn = (title: string, content: Content) => {
  Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(12) }, () => {
    Text(title, { as: "h1", style: Type.page });
    content();
  });
};

/** Links below each other on wide screens, and in one scrollable line on phones. */
export const SideList = (label: string, content: Content) => {
  Element("nav", { modifier: Modifier.fillMaxWidth(), attrs: { "aria-label": label } }, () => {
    Element("ul", {
      modifier: Modifier.css({ display: "flex", gap: "4px", "overflow-x": "auto", "scrollbar-width": "thin" }).lg((m) => m.css({ "flex-direction": "column" })),
    }, content);
  });
};

export interface SideLinkProps {
  /** Spell out the default choice too (`?filter=upcoming`): Link marks a bare path as current whatever the parameters are. */
  href: string;
  label: string;
  selected: boolean;
  icon?: string | string[];
}
export const SideLink = (p: SideLinkProps) => {
  Element("li", { modifier: Modifier.css({ "flex-shrink": "0" }), attrs: { "aria-current": p.selected ? "true" : null } }, () => {
    Link({
      href: p.href,
      modifier: Modifier
        .css({ display: "flex", "align-items": "center", gap: "12px", "text-decoration": "none", "white-space": "nowrap", "outline-offset": "-2px" })
        .heightIn({ min: 44 }).padding({ horizontal: 12, vertical: 6 }).borderRadius(8)
        .color(p.selected ? Colors.onPrimaryContainer : Colors.onSurface).background(p.selected ? Tones.primarySoft : "transparent")
        .hover((m) => (p.selected ? m : m.background(Tones.hover))),
    }, () => {
      if (p.icon) Icon(p.icon, { size: 22 });
      Text(p.label, { style: Type.strong });
    });
  });
};
