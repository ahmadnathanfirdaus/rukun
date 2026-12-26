import { Arrangement, Column, Form, Grid, Modifier, mutableStateOf, remember, rememberLocale, rememberViewModel, type FormFieldProps } from "compose-typescript";
import { Colors, Dialog, SecureTextField, Text, TextField } from "compose-typescript/ui";
import { formatDate, isLocalDate, rememberToday, type DateProblem } from "compose-typescript/date";
import { DatePickerField } from "compose-typescript/ui/date";
import { OLDEST_BIRTHDAY } from "../../domain/session/registration.ts";
import { stringResource } from "../../resources/auth/strings.ts";
import { CityChoice } from "../shared/city-choice.ts";
import { DateTexts } from "../shared/date-texts.ts";
import { FieldTexts } from "../shared/field-texts.ts";
import { FormSteps } from "../shared/form-steps.ts";
import { InterestChoice } from "../shared/interest-choice.ts";
import { Type } from "../theme/theme.ts";
import { RegisterViewModel, type Authenticator } from "./auth-view-models.ts";
import { ProblemText } from "./auth-texts.ts";

export const RegisterDialog = (auth: Authenticator, open: boolean, onClose: () => void) => {
  Dialog({ open, onDismissRequest: onClose, label: stringResource("register_title"), closeOnBack: true, modifier: Modifier.padding(20) }, () => {
    DateTexts(() => FieldTexts(() => RegisterForm(auth)));
  });
};

/** In three parts, so nobody faces seven fields at once. The last one may stay empty. */
const RegisterForm = (auth: Authenticator) => {
  const { form } = rememberViewModel(() => new RegisterViewModel(auth));
  Form({ state: form, label: stringResource("register_title"), modifier: Modifier.fillMaxWidth() }, () => {
    Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(14) }, () => {
      Text(stringResource("register_title"), { as: "h2", style: Type.page });
      Text(stringResource("register_intro"), { as: "p", style: Type.body, color: Colors.muted });
      FormSteps({
        label: stringResource("register_steps"), form, submitLabel: stringResource("register"), submittingLabel: stringResource("sign_in_busy"),
        steps: [
          { id: "person", label: stringResource("register_step_person"), fields: ["firstName", "lastName", "birthday"], content: () => PersonStep(form) },
          { id: "account", label: stringResource("register_step_account"), fields: ["email", "password"], content: () => AccountStep(form) },
          { id: "about", label: stringResource("register_step_about"), fields: ["city", "interests"], optional: true, content: () => AboutStep(form) },
        ],
      });
      ProblemText(form.error);
    });
  });
};

type Registering = RegisterViewModel["form"];

const PersonStep = (form: Registering) => {
  Grid({ columns: { base: 1, sm: 2 }, gap: 12 }, () => {
    TextField({ label: stringResource("first_name"), autocomplete: "given-name", maxLength: 50, required: true, ...form.field("firstName") });
    TextField({ label: stringResource("last_name"), autocomplete: "family-name", maxLength: 50, ...form.field("lastName") });
  });
  Birthday(form.field("birthday"));
};

const AccountStep = (form: Registering) => {
  TextField({ label: stringResource("email"), type: "email", autocomplete: "email", maxLength: 254, required: true, ...form.field("email") });
  SecureTextField({
    label: stringResource("password"), showLabel: stringResource("password_show"), autocomplete: "new-password", maxLength: 200, required: true,
    supportingText: stringResource("password_hint"), ...form.field("password"),
  });
};

const AboutStep = (form: Registering) => {
  Text(stringResource("register_about"), { as: "p", style: Type.body, color: Colors.muted });
  CityChoice({ label: stringResource("city"), placeholder: stringResource("city_none"), ...form.field("city") });
  InterestChoice(form.field("interests"));
};

/** Shows how a date is written in this language, because the order of day and month differs. */
const EXAMPLE = "1995-05-17";

const Birthday = ({ value, onValueChange, error, ...field }: FormFieldProps<string>) => {
  const locale = rememberLocale();
  const problem = remember(() => mutableStateOf<DateProblem | null>(null));
  const today = rememberToday().value;
  DatePickerField({
    ...field, label: stringResource("birthday"), autocomplete: "bday", required: true, supportingText: stringResource("birthday_hint"),
    placeholder: formatDate(EXAMPLE, locale, "numeric"), initialView: "years", min: OLDEST_BIRTHDAY, max: today ?? undefined,
    value: isLocalDate(value) ? value : null, onValueChange: (date) => onValueChange(date ?? ""), onProblemChange: (next) => { problem.value = next; },
    // Someone born in the future is too young as well. Anything else that is wrong with the text, the field says itself;
    // for the form it is a date that was not filled in.
    error: problem.value === "too-late" ? stringResource("error_age") : problem.value ? null : error,
  });
};
