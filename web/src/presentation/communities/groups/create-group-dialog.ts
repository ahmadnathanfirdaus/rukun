import { RadioGroup, Select, TextArea, TextField } from "compose-typescript/ui";
import { GROUP_CATEGORIES, GROUP_LIMITS } from "../../../domain/communities/groups/group.ts";
import { stringResource } from "../../../resources/communities/groups/strings.ts";
import { FormDialog } from "../form-dialog.ts";
import type { GroupsViewModel } from "./groups-view-model.ts";

export const CreateGroupDialog = (vm: GroupsViewModel) => {
  const { form } = vm;
  const { isPrivate } = form.values;
  FormDialog({
    open: vm.creating.value, title: stringResource("groups_create"), submitLabel: stringResource("group_form_submit"), form,
    onDismiss: () => { vm.creating.value = false; },
  }, () => {
    TextField({ label: stringResource("group_form_name"), required: true, maxLength: GROUP_LIMITS.name, autocomplete: "off", ...form.field("name") });
    Select({
      label: stringResource("group_form_category"), required: true, placeholder: stringResource("group_form_category_none"),
      options: GROUP_CATEGORIES.map((value) => ({ value, label: stringResource(`group_category_${value}`) })), ...form.field("category"),
    });
    RadioGroup({
      label: stringResource("group_form_privacy"),
      options: [{ value: "public", label: stringResource("group_public") }, { value: "private", label: stringResource("group_private") }],
      value: isPrivate ? "private" : "public", onValueChange: (v) => form.set("isPrivate", v === "private"),
    });
    TextArea({
      label: stringResource("group_form_description"), rows: 4, maxLength: GROUP_LIMITS.description,
      supportingText: stringResource(isPrivate ? "group_private_body" : "group_public_body"), ...form.field("description"),
    });
  });
};
