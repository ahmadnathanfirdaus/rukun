import { Arrangement, Column, Form, Grid, Modifier, mutableStateOf, remember, rememberLocale, rememberViewModel } from "compose-typescript";
import { Button, Colors, Dialog, SecureTextField, Text, TextField } from "compose-typescript/ui";
import { formatDate, isLocalDate, rememberToday, type DateProblem } from "compose-typescript/date";
import { DatePickerField } from "compose-typescript/ui/date";
import { OLDEST_BIRTHDAY } from "../../domain/session/registration.ts";
import { stringResource } from "../../resources/auth/strings.ts";
import { DateTexts } from "../shared/date-texts.ts";
import { Type } from "../theme/theme.ts";
import { RegisterViewModel, type Authenticator } from "./auth-view-models.ts";
import { AuthNoticeText, errorText } from "./auth-texts.ts";

export const RegisterDialog = (auth: Authenticator, open: boolean, onClose: () => void) => {
  Dialog({ open, onDismissRequest: onClose, label: stringResource("register_title"), closeOnBack: true, modifier: Modifier.padding(20) }, () => DateTexts(() => RegisterForm(auth)));
};

const RegisterForm = (auth: Authenticator) => {
  const vm = rememberViewModel(() => new RegisterViewModel(auth));
  const form = vm.form.value;
  const error = (field: string) => errorText(field, vm.errors.value[field]);

  Form({ onSubmit: () => vm.submit(), label: stringResource("register_title") }, () => {
    Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(14) }, () => {
      Text(stringResource("register_title"), { as: "h2", style: Type.page });
      Text(stringResource("register_intro"), { as: "p", style: Type.body, color: Colors.muted });
      Grid({ columns: { base: 1, sm: 2 }, gap: 12 }, () => {
        TextField({
          label: stringResource("first_name"), autocomplete: "given-name", maxLength: 50, required: true,
          value: form.firstName, onValueChange: (firstName) => vm.edit({ firstName }), error: error("firstName"),
        });
        TextField({
          label: stringResource("last_name"), autocomplete: "family-name", maxLength: 50,
          value: form.lastName, onValueChange: (lastName) => vm.edit({ lastName }), error: error("lastName"),
        });
      });
      TextField({
        label: stringResource("email"), type: "email", autocomplete: "email", maxLength: 254, required: true,
        value: form.email, onValueChange: (email) => vm.edit({ email }), error: error("email"),
      });
      SecureTextField({
        label: stringResource("password"), showLabel: stringResource("password_show"), autocomplete: "new-password", maxLength: 200, required: true,
        supportingText: stringResource("password_hint"),
        value: form.password, onValueChange: (password) => vm.edit({ password }), error: error("password"),
      });
      Birthday(form.birthday, (birthday) => vm.edit({ birthday }), error("birthday"));
      AuthNoticeText(vm.notice.value);
      Button({ type: "submit", loading: vm.busy.value, loadingLabel: stringResource("sign_in_busy"), modifier: Modifier.fillMaxWidth() }, () => {
        Text(stringResource("register"));
      });
    });
  });
};

/** Shows how a date is written in this language, because the order of day and month differs. */
const EXAMPLE = "1995-05-17";

const Birthday = (value: string, onValueChange: (birthday: string) => void, error: string | null) => {
  const locale = rememberLocale();
  const problem = remember(() => mutableStateOf<DateProblem | null>(null));
  const today = rememberToday().value;
  DatePickerField({
    label: stringResource("birthday"), autocomplete: "bday", required: true, supportingText: stringResource("birthday_hint"),
    placeholder: formatDate(EXAMPLE, locale, "numeric"), initialView: "years", min: OLDEST_BIRTHDAY, max: today ?? undefined,
    value: isLocalDate(value) ? value : null, onValueChange: (date) => onValueChange(date ?? ""), onProblemChange: (next) => { problem.value = next; },
    // Someone born in the future is too young as well. Anything else that is wrong with the text, the field says itself;
    // for the form it is a date that was not filled in.
    error: problem.value === "too-late" ? stringResource("error_age") : problem.value ? null : error,
  });
};
