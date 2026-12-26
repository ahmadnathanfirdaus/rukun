import { Icon, LaunchedEffect, rememberLocale } from "compose-typescript";
import { Colors, Timeline } from "compose-typescript/ui";
import type { GroupLogEntry, GroupLogKind } from "rukun-contract";
import { getString, stringResource } from "../../../../resources/communities/group-care/strings.ts";
import { Card } from "../../../shared/card.ts";
import { Icons } from "../../../shared/icons.ts";
import { EmptyState } from "../../../shared/states.ts";
import { narrowCard } from "../../bands.ts";
import { formatMoment } from "../../dates.ts";
import { MorePages, PagedContent } from "../../paged.ts";
import type { GroupCareViewModel } from "./group-care-view-model.ts";

const ICONS: Record<GroupLogKind, string | string[]> = {
  created: Icons.star, details_changed: Icons.edit, request_approved: Icons.plus, request_declined: Icons.close, member_removed: Icons.logout,
  admin_added: Icons.shield, admin_removed: Icons.shield, post_removed: Icons.trash, post_kept: Icons.check,
};
const SERIOUS: readonly GroupLogKind[] = ["member_removed", "post_removed"];

/** What the admins did, the newest first. */
export const GroupHistory = (vm: GroupCareViewModel) => {
  const locale = rememberLocale();
  LaunchedEffect(true, () => { if (!vm.log.hasLoaded) vm.log.refresh(); });
  Card(() => PagedContent({ pager: vm.log, empty: () => EmptyState({ icon: "history", title: stringResource("history_empty") }) }, (entries) => {
    Timeline({
      label: stringResource("tab_history"),
      items: entries.map((entry) => ({
        id: String(entry.id), title: sentenceOf(entry, locale), time: formatMoment(entry.createdAt, locale), dateTime: entry.createdAt,
        icon: () => Icon(ICONS[entry.kind], { size: 16 }), color: SERIOUS.includes(entry.kind) ? Colors.error : undefined,
      })),
    });
    if (vm.log.hasMore) MorePages(vm.log);
  }), narrowCard);
};

const sentenceOf = ({ kind, actor, subject }: GroupLogEntry, locale: string): string => getString(locale, `log_${kind}`, actor.name, subject?.name ?? "");
