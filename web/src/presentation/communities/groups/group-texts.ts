import type { GroupSummary } from "rukun-contract";
import { GROUP_CATEGORIES } from "../../../domain/communities/groups/group.ts";
import { stringResource } from "../../../resources/communities/groups/strings.ts";
import { formatCount } from "../../shared/time.ts";

/** Categories the app does not know yet are shown as the server wrote them. Call it while composing. */
export const groupCategoryLabel = (category: string): string => {
  const known = GROUP_CATEGORIES.find((c) => c === category);
  return known ? stringResource(`group_category_${known}`) : category;
};

/** "Open group, 1.2K members" */
export const groupFacts = (group: GroupSummary, locale: string): string =>
  `${stringResource(group.isPrivate ? "group_private" : "group_public")} · ${stringResource("group_members_count", formatCount(group.memberCount, locale))}`;
