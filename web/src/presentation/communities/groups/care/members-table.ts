import { Column, DisposableEffect, LaunchedEffect, Modifier, mutableStateOf, remember, rememberLocale, rememberPagination, rememberDataTableState, type DataColumn, type DataTableSelection } from "compose-typescript";
import { AlertDialog, Button, Colors, DataTable, Text } from "compose-typescript/ui";
import type { ManagedMember } from "rukun-contract";
import { MEMBER_SORTS, type MembersQuery } from "../../../../domain/communities/groups/group-care.ts";
import { stringResource as commonString } from "../../../../resources/common/strings.ts";
import { getString, stringResource } from "../../../../resources/communities/group-care/strings.ts";
import { pageLabels, tableLabels } from "../../../shared/table-labels.ts";
import { rememberMe } from "../../../shell/locals.ts";
import { Type } from "../../../theme/theme.ts";
import { formatDay } from "../../dates.ts";
import type { ChosenMembers, GroupCareViewModel } from "./group-care-view-model.ts";
import { MemberActions } from "./member-actions.ts";
import { MemberName, RoleLabel } from "./member-name.ts";
import { MemberViews } from "./member-views.ts";

/** The columns that show from the start fit next to each other from here on. */
const CARDS_BELOW = 950;
const NEWEST_FIRST = { column: "joined", descending: true };
const body = (text: string) => Text(text, { style: Type.body });

const columnsOf = (vm: GroupCareViewModel, locale: string, myId: number, onRemove: (member: ManagedMember) => void): DataColumn<ManagedMember>[] => [
  { id: "name", header: getString(locale, "column_name"), value: (m) => m.person.name, cell: (m) => MemberName(m), interactive: true, hideable: false, minWidth: 190 },
  {
    id: "role", header: getString(locale, "column_role"), sortable: false, width: 120, value: (m) => (m.isAdmin ? "admin" : "member"), cell: (m) => RoleLabel(m.isAdmin),
    filter: { type: "choice", options: (["admin", "member"] as const).map((value) => ({ value, label: getString(locale, `role_${value}`) })) },
  },
  { id: "joined", header: getString(locale, "column_joined"), descendingFirst: true, width: 165, value: (m) => m.joinedAt, cell: (m) => body(formatDay(m.joinedAt, locale)) },
  { id: "posts", header: getString(locale, "column_posts"), descendingFirst: true, align: "end", width: 145, value: (m) => m.postCount, cell: (m) => body(String(m.postCount)) },
  {
    id: "lastPost", header: getString(locale, "column_last_post"), sortable: false, initiallyHidden: true, width: 165, value: (m) => m.lastPostAt,
    cell: (m) => (m.lastPostAt ? body(formatDay(m.lastPostAt, locale)) : Text(getString(locale, "never"), { style: Type.body, color: Colors.muted })),
  },
  {
    id: "reports", header: getString(locale, "column_reports"), descendingFirst: true, align: "end", width: 165, value: (m) => m.reportCount,
    cell: (m) => Text(String(m.reportCount), { style: m.reportCount ? Type.strong : Type.body, color: m.reportCount ? Colors.error : undefined }),
  },
  { id: "actions", header: getString(locale, "column_actions"), hideable: false, width: 115, interactive: true, cell: (m) => { if (m.person.id !== myId) MemberActions(vm, m, () => onRemove(m)); } },
];

interface Removal {
  chosen: ChosenMembers;
  count: number;
  /** Only for a single member. */
  name: string | null;
  onDone?: () => void;
}

/** Both or neither of the two mean everybody. */
const roleOf = (chosen: unknown): MembersQuery["role"] => (Array.isArray(chosen) && chosen.length === 1 ? (chosen[0] as "admin" | "member") : "all");

/** Order and page are in the address, and the server does the work. */
export const MembersTable = (vm: GroupCareViewModel) => {
  const locale = rememberLocale();
  const { id: myId } = rememberMe();
  const removing = remember(() => mutableStateOf<Removal | null>(null));
  const table = rememberDataTableState({ storageKey: "group-members" });
  const pagination = rememberPagination({ defaultPageSize: 20, pageSizes: [20, 50, 100], sortColumns: MEMBER_SORTS, defaultSort: NEWEST_FIRST });
  const asked = remember(() => mutableStateOf({ search: table.search, role: roleOf(table.filters.role) }));
  const sort = pagination.sort ?? NEWEST_FIRST;
  const query: MembersQuery = {
    ...asked.value, page: pagination.page, pageSize: pagination.pageSize, descending: sort.descending, sort: MEMBER_SORTS.find((name) => name === sort.column) ?? "joined",
  };
  LaunchedEffect(JSON.stringify(query), () => vm.showMembers(query));

  const columns = remember(vm, locale, myId, () => columnsOf(vm, locale, myId, ({ person }) => { removing.value = { chosen: [person.id], count: 1, name: person.name }; }));
  const labels = remember(locale, () => {
    const joined = getString(locale, "column_joined");
    const words = tableLabels(locale);
    return {
      ...words,
      ascending: (header: string) => (header === joined ? getString(locale, "joined_oldest") : words.ascending!(header)),
      descending: (header: string) => (header === joined ? getString(locale, "joined_newest") : words.descending!(header)),
    };
  });
  const page = vm.members.value;
  const status = vm.membersStatus.value;
  // The state of the table hears about the order while the table is drawn, which is after the views above it. So they look once more.
  const arranged = remember(() => mutableStateOf(""));
  const now = `${sort.column} ${sort.descending} ${page !== null}`;
  DisposableEffect(now, () => { arranged.value = now; });
  Column({ modifier: Modifier.fillMaxWidth() }, () => {
    MemberViews(vm, table, arranged.value);
    DataTable({
      caption: stringResource("members_caption"), hideCaption: true, state: table, columns, labels, searchable: true, hasViewMenu: true, hasColumnMenu: true,
      rows: page?.items ?? [], rowKey: (m) => m.person.id, rowLabel: (m) => m.person.name, cardsBelow: CARDS_BELOW,
      loading: status === "loading" || vm.isChangingMembers.value, failed: status === "failed" ? commonString("load_failed") : null, onRetry: () => vm.loadMembers(),
      pagination: page?.totalItems ? { ...pagination, totalItems: page.totalItems, labels: pageLabels(locale, stringResource("members_pages")) } : undefined,
      onQueryChange: ({ search, filters }) => {
        const next = { search: search.trim(), role: roleOf(filters.role) };
        if (next.search === asked.value.search && next.role === asked.value.role) return;
        asked.value = next;
        table.clearSelection();
        if (pagination.page > 1) pagination.onPageChange(1);
      },
      selectable: true, selectionActions: (selection) => SelectionActions(vm, selection, page?.totalItems ?? 0, (removal) => { removing.value = removal; }),
    });
  });
  RemoveQuestion(vm, removing.value, () => { removing.value = null; });
};

const SelectionActions = (vm: GroupCareViewModel, { keys, isAll, clear }: DataTableSelection<ManagedMember>, total: number, onRemove: (removal: Removal) => void) => {
  const chosen: ChosenMembers = isAll ? "all" : keys.map(Number);
  const action = (label: string, onClick: () => void) =>
    Button({ variant: "text", size: "small", enabled: !vm.isChangingMembers.value, onClick }, () => Text(label));
  action(stringResource("make_admin"), () => vm.setAdmin(chosen, true, clear));
  action(stringResource("end_admin"), () => vm.setAdmin(chosen, false, clear));
  action(stringResource("take_out"), () => onRemove({ chosen, count: isAll ? total : keys.length, name: null, onDone: clear }));
};

const RemoveQuestion = (vm: GroupCareViewModel, removal: Removal | null, onClose: () => void) => {
  AlertDialog({
    open: removal !== null, destructive: true,
    title: removal?.name ? stringResource("remove_one_title", removal.name) : stringResource("remove_many_title", removal?.count ?? 0), text: stringResource("remove_body"),
    confirmLabel: stringResource("take_out"), dismissLabel: commonString("cancel"), onDismissRequest: onClose,
    onConfirm: () => {
      if (removal) vm.removeMembers(removal.chosen, removal.onDone);
      onClose();
    },
  });
};
