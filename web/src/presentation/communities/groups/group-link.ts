import { Alignment, Arrangement, Image, Link, Modifier, Row } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import type { GroupSummary } from "rukun-contract";
import { Tones, Type } from "../../theme/theme.ts";

/** Small picture and name on one line, for menus. */
export const GroupLink = (group: GroupSummary) => {
  Link({
    href: `/groups/${group.slug}`,
    modifier: Modifier.color("inherit").css({ display: "block", "text-decoration": "none", "outline-offset": "-2px" })
      .padding(8).borderRadius(8).hover((m) => m.background(Tones.hover)),
  }, () => {
    Row({ verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(12) }, () => {
      Image({
        src: group.coverUrl, contentDescription: "", width: 36, height: 36, contentScale: "cover",
        modifier: Modifier.size(36).borderRadius(8).background(Colors.surfaceVariant).css({ "flex-shrink": "0" }),
      });
      Text(group.name, { style: Type.strong, maxLines: 1 });
    });
  });
};
