import { Alignment, Arrangement, Column, Modifier, Row } from "compose-typescript";
import { Badge, Breadcrumbs, NavigationTabs, SkeletonTable, SkeletonText, Text } from "compose-typescript/ui";
import type { Group } from "rukun-contract";
import { stringResource } from "../../../../resources/communities/group-care/strings.ts";
import { Card } from "../../../shared/card.ts";
import { TitleOf } from "../../../shared/page-title.ts";
import { EmptyState, ErrorNotice } from "../../../shared/states.ts";
import { GroupTheme } from "../../../theme/group-theme.ts";
import { Tones, Type } from "../../../theme/theme.ts";
import { contentBand, headerBand, tabBand } from "../../bands.ts";
import { rememberNavigate } from "../../navigation.ts";
import type { GroupCareViewModel } from "./group-care-view-model.ts";
import { GroupDetails } from "./group-details.ts";
import { GroupHistory } from "./group-history.ts";
import { MembersTable } from "./members-table.ts";
import { ReportList } from "./report-list.ts";

export const CARE_TABS = ["members", "reports", "history", "details"] as const;
export type CareTab = (typeof CARE_TABS)[number];
export const parseCareTab = (value: string | null): CareTab => CARE_TABS.find((tab) => tab === value) ?? "members";

export const GroupCareScreen = (vm: GroupCareViewModel, slug: string, tab: CareTab) => {
  const state = vm.group.state.value;
  if (state.status === "loading") return Loading();
  if (state.status === "error") return ErrorNotice(() => vm.group.refresh());
  const group = state.data;
  if (!group) return NotForYou(slug);
  GroupTheme(group.accent, () => Care(vm, group, tab));
};

const Care = (vm: GroupCareViewModel, group: Group, tab: CareTab) => {
  TitleOf(`${stringResource("title")}: ${group.name}`);
  Column({ modifier: Modifier.fillMaxWidth() }, () => {
    Column({ as: "header", modifier: headerBand.css({ "padding-block": "16px 8px" }), verticalArrangement: Arrangement.spacedBy(8) }, () => {
      Breadcrumbs({
        label: stringResource("path"), moreLabel: stringResource("path_more"),
        items: [{ label: stringResource("groups"), href: "/groups" }, { label: group.name, href: `/groups/${group.slug}` }, { label: stringResource("title") }],
      });
      Row({ verticalAlignment: Alignment.CenterVertically }, () => Text(stringResource("heading", group.name), { as: "h1", style: Type.page }));
    });
    Tabs(vm, group, tab);
    Column({ modifier: contentBand, verticalArrangement: Arrangement.spacedBy(16) }, () => {
      if (tab === "members") MembersTable(vm);
      else if (tab === "reports") ReportList(vm);
      else if (tab === "history") GroupHistory(vm);
      else GroupDetails(vm, group);
    });
  });
};

const Tabs = (vm: GroupCareViewModel, group: Group, selected: CareTab) => {
  const waiting = vm.reportCount.value;
  NavigationTabs({
    label: stringResource("tabs"), modifier: tabBand,
    tabs: CARE_TABS.map((id) => ({
      href: `/groups/${group.slug}/manage?tab=${id}`, label: stringResource(`tab_${id}`), selected: id === selected,
      ...(id === "reports" && waiting > 0 && {
        badge: () => Badge({ count: waiting, color: Tones.badge, contentColor: "#fff" }), contentDescription: stringResource("tab_reports_waiting", waiting),
      }),
    })),
  });
};

const Loading = () => {
  Column({ modifier: contentBand, verticalArrangement: Arrangement.spacedBy(16) }, () => {
    SkeletonText({ lines: 2 });
    Card(() => SkeletonTable({ rows: 8, columns: 4 }));
  });
};

/** The server says the same about groups that do not exist. */
const NotForYou = (slug: string) => {
  const navigate = rememberNavigate();
  EmptyState({
    as: "h1", icon: "shield", title: stringResource("not_admin"), body: stringResource("not_admin_body"),
    action: { label: stringResource("to_group"), onClick: () => navigate(`/groups/${slug}`) },
  });
};
