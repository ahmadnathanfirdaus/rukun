import { RadioGroup, Select, TextArea, TextField } from "compose-typescript/ui";
import { GROUP_CATEGORIES, GROUP_LIMITS } from "../../../domain/communities/groups/group.ts";
import { stringResource } from "../../../resources/communities/groups/strings.ts";
import { FormDialog } from "../form-dialog.ts";
import { fieldError } from "../field-error.ts";
import type { GroupsViewModel } from "./groups-view-model.ts";

export const CreateGroupDialog = (vm: GroupsViewModel) => {
  const { form } = vm;
  const values = form.values.value;
  const errors = form.errors.value;
  FormDialog({
    open: vm.creating.value,
    title: stringResource("groups_create"),
    submitLabel: stringResource("group_form_submit"),
    saving: form.saving.value,
    isChanged: form.isChanged.value,
    onSubmit: () => form.submit(),
    onDismiss: () => { vm.creating.value = false; },
  }, () => {
    TextField({
      label: stringResource("group_form_name"), name: "group-name", required: true, maxLength: GROUP_LIMITS.name, autocomplete: "off",
      value: values.name, onValueChange: (name) => form.edit({ name }), error: fieldError(errors, "name"),
    });
    Select({
      label: stringResource("group_form_category"), required: true, placeholder: stringResource("group_form_category_none"),
      options: GROUP_CATEGORIES.map((value) => ({ value, label: stringResource(`group_category_${value}`) })),
      value: values.category, onValueChange: (category) => form.edit({ category }), error: fieldError(errors, "category"),
    });
    RadioGroup({
      label: stringResource("group_form_privacy"),
      options: [{ value: "public", label: stringResource("group_public") }, { value: "private", label: stringResource("group_private") }],
      value: values.isPrivate ? "private" : "public", onValueChange: (v) => form.edit({ isPrivate: v === "private" }),
    });
    TextArea({
      label: stringResource("group_form_description"), rows: 4, maxLength: GROUP_LIMITS.description,
      supportingText: stringResource(values.isPrivate ? "group_private_body" : "group_public_body"),
      value: values.description, onValueChange: (description) => form.edit({ description }), error: fieldError(errors, "description"),
    });
  });
};
