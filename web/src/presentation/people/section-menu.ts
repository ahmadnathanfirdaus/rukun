import { Element, Icon, Modifier, key } from "compose-typescript";
import { Badge, Colors, NavigationDrawerItem } from "compose-typescript/ui";
import { Tones } from "../theme/theme.ts";
import { onIntent } from "../shared/on-demand.ts";

export interface Section {
  id: string;
  href: string;
  label: string;
  icon: string | string[];
  count?: number;
  /** Runs a little before someone goes there, for a section with code of its own. */
  onIntent?: () => unknown;
}

const item = Modifier.width("auto").borderRadius(8).css({ gap: "10px", "white-space": "nowrap", "min-height": "44px" }).padding({ horizontal: 12, vertical: 4 })
  .lg((m) => m.width("100%"));

/** Sections inside a SidebarPage: a scrolling row of pills on phones, a list on wide screens. */
export const SectionMenu = (p: { label: string; sections: Section[]; selected: string }) => {
  Element("nav", { modifier: Modifier.fillMaxWidth(), attrs: { "aria-label": p.label } }, () => {
    Element("ul", {
      modifier: Modifier.css({ display: "flex", gap: "4px", "overflow-x": "auto", padding: "2px" }).lg((m) => m.css({ "flex-direction": "column" })),
    }, () => {
      for (const { id, href, label, icon, count, onIntent: prepare } of p.sections) {
        key(id, () => Element("li", { modifier: Modifier.css({ "flex-shrink": "0" }).then(prepare && onIntent(prepare)) }, () => NavigationDrawerItem({
          href, label, selected: id === p.selected, color: Colors.onSurface, modifier: item, icon: () => Icon(icon, { size: 22 }),
          badge: count ? () => Badge({ count, color: Tones.badge, contentColor: "#ffffff" }) : undefined,
        })));
      }
    });
  });
};
