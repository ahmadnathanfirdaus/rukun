import { Alignment, Arrangement, Column, Icon, Modifier, key } from "compose-typescript";
import { Colors, SkeletonCard, SkeletonListItem, Text } from "compose-typescript/ui";
import { stringResource } from "../../resources/common/strings.ts";
import { Type } from "../theme/theme.ts";
import { ActionButton } from "./buttons.ts";
import { Icons } from "./icons.ts";

/** Nothing to show yet, with an optional next step. */
export const EmptyState = (p: { title: string; /** "h1" when this is all there is on the page. */ as?: "h1" | "p"; body?: string; icon?: keyof typeof Icons; action?: { label: string; onClick: () => void } }) => {
  Column({
    modifier: Modifier.fillMaxWidth().padding({ horizontal: 16, vertical: 40 }).css({ "text-align": "center" }),
    horizontalAlignment: Alignment.CenterHorizontally,
    verticalArrangement: Arrangement.spacedBy(8),
  }, () => {
    if (p.icon) Icon(Icons[p.icon], { size: 48, strokeWidth: 1.25, modifier: Modifier.color(Colors.muted) });
    Text(p.title, { as: p.as ?? "p", style: Type.title });
    if (p.body) Text(p.body, { as: "p", style: Type.body, color: Colors.muted });
    if (p.action) ActionButton({ ...p.action, tone: "soft" });
  });
};

export const ErrorNotice = (retry?: () => void) => {
  Column({ modifier: Modifier.fillMaxWidth().padding(24).attr("role", "alert"), horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(10) }, () => {
    Text(stringResource("load_failed"), { as: "p", style: Type.body });
    if (retry) ActionButton({ label: stringResource("retry"), onClick: retry });
  });
};

export const PostSkeletons = (count = 2) => {
  Column({ modifier: Modifier.fillMaxWidth().attr("role", "status").semantics(stringResource("loading")), verticalArrangement: Arrangement.spacedBy(16) }, () => {
    for (let i = 0; i < count; i++) key(i, () => SkeletonCard({ hasHeader: true, mediaHeight: 220, lines: 0 }));
  });
};

/** Placeholders in the shape of a list of people, messages, or notifications. */
export const RowSkeletons = (count = 4) => {
  Column({ modifier: Modifier.fillMaxWidth().attr("role", "status").semantics(stringResource("loading")) }, () => SkeletonListItem({ count }));
};
