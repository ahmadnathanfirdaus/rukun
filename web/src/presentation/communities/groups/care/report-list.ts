import { Alignment, Arrangement, Column, LaunchedEffect, Link, Row, key, mutableStateOf, rememberLocale, rememberSaveable } from "compose-typescript";
import { ButtonGroup, Colors, LoadingOverlay, SegmentedButton, SingleChoiceSegmentedButtonRow, Text } from "compose-typescript/ui";
import type { PostReport } from "rukun-contract";
import { stringResource } from "../../../../resources/communities/group-care/strings.ts";
import { AvatarLink, PersonLink } from "../../../shared/avatar.ts";
import { ActionButton } from "../../../shared/buttons.ts";
import { Card } from "../../../shared/card.ts";
import { Icons } from "../../../shared/icons.ts";
import { PagedItems } from "../../../shared/paged-items.ts";
import { EmptyState } from "../../../shared/states.ts";
import { rememberTimeAgo } from "../../../shared/time.ts";
import { Modifier } from "../../../theme/modifier.ts";
import { Type } from "../../../theme/theme.ts";
import { narrowCard } from "../../bands.ts";
import type { GroupCareViewModel } from "./group-care-view-model.ts";

export const ReportList = (vm: GroupCareViewModel) => {
  const isOpen = rememberSaveable(() => mutableStateOf(true));
  const pager = isOpen.value ? vm.openReports : vm.closedReports;
  LaunchedEffect(pager, () => { if (!pager.hasLoaded) pager.refresh(); });
  Column({ modifier: narrowCard.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(16) }, () => {
    SingleChoiceSegmentedButtonRow({ label: stringResource("reports_shown") }, () => {
      for (const open of [true, false]) {
        key(String(open), () => SegmentedButton({ selected: isOpen.value === open, onClick: () => { isOpen.value = open; } }, () => Text(stringResource(open ? "reports_open" : "reports_closed"))));
      }
    });
    key(String(isOpen.value), () => PagedItems({
      pager, gap: 12, label: stringResource("tab_reports"),
      empty: () => EmptyState({ icon: "flag", title: stringResource(isOpen.value ? "reports_empty" : "reports_closed_empty"), body: isOpen.value ? stringResource("reports_empty_body") : undefined }),
    }, (report) => ReportCard(vm, report)));
  });
};

const ReportCard = (vm: GroupCareViewModel, report: PostReport) => {
  const locale = rememberLocale();
  LoadingOverlay({ active: vm.deciding.value === report.id, label: stringResource("deciding") }, () => Card(() => {
    Row({ modifier: Modifier.fillMaxWidth(), verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(12) }, () => {
      AvatarLink(report.author, { size: 40 });
      Column({ modifier: Modifier.weight(1) }, () => {
        PersonLink(report.author);
        Text(stringResource(`reason_${report.reason}`), { style: Type.small, color: Colors.error, fontWeight: 600 });
      });
    });
    Text(report.excerpt || stringResource("no_text"), { as: "p", style: Type.body, maxLines: 4, color: report.excerpt ? undefined : Colors.muted });
    Column({ modifier: Modifier.fillMaxWidth().padding(10).borderRadius(8).background(Colors.surfaceVariant), verticalArrangement: Arrangement.spacedBy(2) }, () => {
      Text(stringResource("reported_by", report.reporter.name, rememberTimeAgo(report.createdAt, locale)), { style: Type.small });
      if (report.note) Text(`“${report.note}”`, { as: "p", style: Type.body });
    });
    if (report.status === "open") Decision(vm, report);
    else Text(outcomeOf(report), { style: Type.small, color: Colors.muted });
  }));
};

const outcomeOf = ({ status, handledBy }: PostReport): string => {
  if (!handledBy) return stringResource("outcome_by_author");
  return stringResource(status === "kept" ? "outcome_kept" : "outcome_removed", handledBy.name);
};

const Decision = (vm: GroupCareViewModel, report: PostReport) => {
  Row({ wrap: true, modifier: Modifier.fillMaxWidth(), verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(12, Arrangement.SpaceBetween) }, () => {
    ButtonGroup({ label: stringResource("decision") }, () => {
      ActionButton({ label: stringResource("keep_post"), icon: Icons.check, onClick: () => vm.decide(report, "kept") });
      ActionButton({ label: stringResource("remove_post"), icon: Icons.trash, onClick: () => vm.decide(report, "removed") });
    });
    Link({ href: `/posts/${report.postId}`, modifier: Modifier.color(Colors.primaryText) }, () => Text(stringResource("see_post"), { style: Type.strong }));
  });
};
