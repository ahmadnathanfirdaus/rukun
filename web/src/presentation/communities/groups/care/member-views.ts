import { Alignment, Arrangement, Box, Form, Icon, Modifier, Row, key, mutableStateOf, remember, type DataTableState, type DataTableView } from "compose-typescript";
import { Button, ChipGroup, FilterChip, InputChip, Popup, Text, TextField } from "compose-typescript/ui";
import { VIEW_NAME_LIMIT } from "../../../../domain/communities/groups/group-care.ts";
import { stringResource } from "../../../../resources/communities/group-care/strings.ts";
import { ActionButton } from "../../../shared/buttons.ts";
import { Icons } from "../../../shared/icons.ts";
import type { GroupCareViewModel } from "./group-care-view-model.ts";

/** What admins look for most. */
const READY: readonly { id: string; label: "view_all" | "view_reported" | "view_active" | "view_admins"; view: DataTableView }[] = [
  { id: "all", label: "view_all", view: { search: "", filters: {}, sort: [{ column: "joined", descending: true }] } },
  { id: "reported", label: "view_reported", view: { search: "", filters: {}, sort: [{ column: "reports", descending: true }] } },
  { id: "active", label: "view_active", view: { search: "", filters: {}, sort: [{ column: "posts", descending: true }] } },
  { id: "admins", label: "view_admins", view: { search: "", filters: { role: ["admin"] }, sort: [{ column: "name", descending: false }] } },
];

/** Ready views, and those that somebody made: the order, the filters, and the columns of the table under one name. `_arranged` only says that the table changed. */
export const MemberViews = (vm: GroupCareViewModel, table: DataTableState, _arranged: string) => {
  // Worked out here and not in the content below, which does not run again for what is not state.
  const shown = [...READY, ...vm.savedViews].filter(({ view }) => table.isShowing(view as DataTableView)).map(({ id }) => id).join();
  Row({ wrap: true, modifier: Modifier.fillMaxWidth().padding({ bottom: 12 }), verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(8) }, () => {
    ChipGroup({ label: stringResource("views"), scrollable: true, modifier: Modifier.css({ "min-width": "0", "max-width": "100%" }) }, () => {
      for (const { id, label, view } of READY) {
        key(id, () => FilterChip({ label: stringResource(label), selected: shown.split(",").includes(id), onClick: () => table.showView(view) }));
      }
      for (const { id, name, view } of vm.savedViews) {
        key(id, () => InputChip({
          label: name, selected: shown.split(",").includes(id), onClick: () => table.showView(view as DataTableView),
          onRemove: () => vm.removeView(id), removeLabel: stringResource("view_remove", name),
        }));
      }
    });
    SaveView((name) => vm.saveView(name, table.saveView(name)));
  });
};

const SaveView = (onSave: (name: string) => void) => {
  const isOpen = remember(() => mutableStateOf(false));
  const name = remember(() => mutableStateOf(""));
  const save = () => {
    if (!name.value.trim()) return;
    onSave(name.value);
    name.value = "";
    isOpen.value = false;
  };
  Box({ modifier: Modifier.position("relative") }, () => {
    ActionButton({
      label: stringResource("view_save"), icon: Icons.plus, onClick: () => { isOpen.value = !isOpen.value; },
      modifier: Modifier.attr("aria-haspopup", "dialog").attr("aria-expanded", String(isOpen.value)),
    });
    Popup({ expanded: isOpen.value, onDismissRequest: () => { isOpen.value = false; }, label: stringResource("view_save"), gap: 8, modifier: Modifier.width("min(300px, calc(100vw - 24px))").padding(14) }, () => {
      Form({ onSubmit: save, label: stringResource("view_save"), modifier: Modifier.css({ display: "grid", gap: "12px" }) }, () => {
        TextField({ label: stringResource("view_name"), value: name.value, onValueChange: (text) => { name.value = text; }, maxLength: VIEW_NAME_LIMIT, supportingText: stringResource("view_name_hint"), autocomplete: "off" });
        Button({ type: "submit", size: "small", enabled: name.value.trim() !== "", leadingIcon: () => Icon(Icons.check, { size: 18 }) }, () => Text(stringResource("view_keep")));
      });
    });
  });
};
