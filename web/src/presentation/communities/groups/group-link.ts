import { Alignment, Arrangement, Image, Link, Row } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import type { GroupSummary } from "rukun-contract";
import { Modifier } from "../../theme/modifier.ts";
import { Type } from "../../theme/theme.ts";

/** Small picture and name on one line, for menus. */
export const GroupLink = (group: GroupSummary) => {
  Link({
    href: `/groups/${group.slug}`,
    modifier: Modifier.plainLink().quietRow().css({ display: "block" }),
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
