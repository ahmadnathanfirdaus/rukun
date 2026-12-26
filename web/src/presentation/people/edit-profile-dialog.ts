import {
  Arrangement, Column, Form, Grid, Modifier, flushSync, key, mutableStateOf, remember, rememberElementRef, rememberLocale,
  rememberNavigationBlocker,
} from "compose-typescript";
import { AlertDialog, Button, FullScreenDialog, Text, TextArea, TextField } from "compose-typescript/ui";
import { PROFILE_LIMITS } from "../../domain/people/profile-form.ts";
import { stringResource as common } from "../../resources/common/strings.ts";
import { getString, stringResource } from "../../resources/people/profile-editor/strings.ts";
import { stringResource as people } from "../../resources/people/strings.ts";
import { DialogHeader } from "./dialog-header.ts";
import type { EditProfileViewModel } from "./edit-profile-view-model.ts";
import { errorText } from "./form-errors.ts";
import { PictureDialog, type PictureRequest } from "./pictures/picture-dialog.ts";
import { PictureField } from "./pictures/picture-field.ts";

/**
 * The form for the own profile. Changes are only thrown away after asking, whether someone closes the form, goes to
 * another page, or closes the tab. For the last one the browser asks in its own words.
 */
export const EditProfileDialog = (vm: EditProfileViewModel | null, onClose: () => void) => {
  const asking = remember(() => mutableStateOf(false));
  const request = remember(() => mutableStateOf<PictureRequest | null>(null));
  const blocker = rememberNavigationBlocker(vm?.hasChanges ?? false);
  const close = () => {
    if (vm?.hasChanges) asking.value = true;
    else onClose();
  };
  const stay = () => {
    asking.value = false;
    blocker.stay();
  };
  const discard = () => {
    const isLeaving = blocker.pending !== null;
    asking.value = false;
    // The form goes away together with the page. Closing it here as well would take a second step back.
    if (isLeaving) blocker.proceed();
    else onClose();
  };
  FullScreenDialog({
    open: vm !== null, onDismissRequest: close, label: people("edit_title"), onlyOnPhones: true, closeOnBack: true,
  }, () => {
    if (vm) EditProfileForm(vm, close, (next) => { request.value = next; });
  });
  PictureDialog({
    request: request.value, onClose: () => { request.value = null; },
    onUse: (kind, photo, crop) => {
      request.value = null;
      vm?.choosePicture(kind, photo, crop);
    },
  });
  AlertDialog({
    // One question, also when the back button both closes the form and leaves the page.
    open: asking.value || blocker.pending !== null, onDismissRequest: stay, closeOnBack: true, destructive: true,
    title: stringResource("discard_title"), text: stringResource("discard_body"),
    dismissLabel: stringResource("discard_keep"), confirmLabel: stringResource("discard_confirm"), onConfirm: discard,
  });
};

const TEXT_FIELDS = [
  { field: "work", label: "field_work" },
  { field: "education", label: "field_education" },
  { field: "city", label: "field_city" },
  { field: "hometown", label: "field_hometown" },
] as const;

const EditProfileForm = (vm: EditProfileViewModel, onClose: () => void, onRequest: (request: PictureRequest) => void) => {
  const form = vm.form.value;
  const errors = vm.errors.value;
  const notice = vm.notice.value;
  const locale = rememberLocale();
  const element = rememberElementRef();
  const submit = () => {
    vm.save();
    flushSync();
    // It may be far away on a phone.
    element.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  };
  /** The length only matters once it comes near, except for the long text. */
  const limit = (field: keyof typeof PROFILE_LIMITS) => ({
    maxLength: PROFILE_LIMITS[field], showCounter: field === "bio" || form[field].length > PROFILE_LIMITS[field] * 0.7,
    counterLabel: (used: number, max: number) => getString(locale, "characters_left", max - used),
  });

  Form({ onSubmit: submit, label: people("edit_title"), modifier: Modifier.ref(element) }, () => {
    DialogHeader({
      title: people("edit_title"), onClose, problem: notice && stringResource(notice),
      action: () => Button({ type: "submit", size: "small", loading: vm.saving.value, loadingLabel: stringResource("saving") }, () => Text(common("save"))),
    });
    Column({ modifier: Modifier.fillMaxWidth().padding(20), verticalArrangement: Arrangement.spacedBy(20) }, () => {
      PictureField(vm, "avatar", onRequest);
      PictureField(vm, "cover", onRequest);
      TextField({
        label: stringResource("field_name"), name: "name", autocomplete: "name", required: true, ...limit("name"),
        value: form.name, onValueChange: (name) => vm.edit({ name }), error: errorText(errors.name),
      });
      TextArea({
        label: stringResource("field_bio"), name: "bio", autoGrow: true, rows: 3, maxRows: 10, ...limit("bio"),
        value: form.bio, onValueChange: (bio) => vm.edit({ bio }), error: errorText(errors.bio),
      });
      Grid({ columns: { base: 1, sm: 2 }, gap: 12 }, () => {
        for (const { field, label } of TEXT_FIELDS) {
          key(field, () => TextField({
            label: people(label), name: field, ...limit(field),
            value: form[field], onValueChange: (value) => vm.edit({ [field]: value }), error: errorText(errors[field]),
          }));
        }
      });
    });
  });
};
