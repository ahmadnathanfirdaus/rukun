import { Arrangement, Column, Element, Image, Link, rememberLocale } from "compose-typescript";
import { Colors, Skeleton, Text } from "compose-typescript/ui";
import type { GroupSummary } from "rukun-contract";
import { Card } from "../../shared/card.ts";
import { Modifier } from "../../theme/modifier.ts";
import { Type } from "../../theme/theme.ts";
import { groupCategoryLabel, groupFacts } from "./group-texts.ts";
import { MembershipButton, type MembershipActions } from "./membership-button.ts";

const plainLink = Modifier.plainLink();
const cover = Modifier.fillMaxWidth().css({ "aspect-ratio": "16 / 9", "object-fit": "cover", "border-radius": "8px 8px 0 0" }).background(Colors.surfaceVariant);

/** Cover, name, and a join button, for the discover grid. */
export const GroupCard = (group: GroupSummary, actions: MembershipActions) => {
  const locale = rememberLocale();
  Card(() => {
    Image({ src: group.coverUrl, contentDescription: "", width: 1200, height: 450, modifier: cover });
    Column({ modifier: Modifier.fillMaxWidth().padding({ horizontal: 16, bottom: 16 }).css({ flex: "1" }), verticalArrangement: Arrangement.spacedBy(4) }, () => {
      Link({ href: `/groups/${group.slug}`, modifier: plainLink.hover((m) => m.css({ "text-decoration": "underline" })) }, () =>
        Text(group.name, { as: "h3", style: Type.title, maxLines: 2 }));
      Text(groupFacts(group, locale), { style: Type.small, color: Colors.muted });
      Text(groupCategoryLabel(group.category), { style: Type.small, color: Colors.muted });
      Element("div", { modifier: Modifier.fillMaxWidth().css({ "margin-top": "auto", "padding-top": "10px" }) }, () =>
        MembershipButton(group, { ...actions, modifier: Modifier.fillMaxWidth() }));
    });
  }, Modifier.padding(0).fillMaxHeight());
};

export const GroupCardSkeleton = () => {
  Card(() => {
    Skeleton({ modifier: Modifier.css({ height: "auto", "aspect-ratio": "16 / 9", "border-radius": "8px 8px 0 0" }) });
    Column({ modifier: Modifier.fillMaxWidth().padding({ horizontal: 16, bottom: 16 }), verticalArrangement: Arrangement.spacedBy(10) }, () => {
      Skeleton({ width: "70%" });
      Skeleton({ width: "45%", height: 12 });
      Skeleton({ height: 36 });
    });
  }, Modifier.padding(0));
};
