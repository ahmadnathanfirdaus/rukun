import { Checkbox, TextArea, TextField } from "compose-typescript/ui";
import { dateOf, localDateTime, plusMinutes, rememberToday } from "compose-typescript/date";
import { DateTimePickerField } from "compose-typescript/ui/date";
import { EVENT_LIMITS } from "../../../domain/communities/events/event.ts";
import { stringResource } from "../../../resources/communities/events/strings.ts";
import { DateTexts } from "../../shared/date-texts.ts";
import { FormDialog } from "../form-dialog.ts";
import { fieldError } from "../field-error.ts";
import type { EventsViewModel } from "./events-view-model.ts";

/** What the end starts out with, once the host wants to say one. */
const USUAL_MINUTES = 120;

export const CreateEventDialog = (vm: EventsViewModel) => {
  const { form } = vm;
  const { title, place, description, hasEnd } = form.values.value;
  const errors = form.errors.value;
  FormDialog({
    open: vm.creating.value,
    title: stringResource("events_create"),
    submitLabel: stringResource("event_form_submit"),
    saving: form.saving.value,
    isChanged: form.isChanged.value,
    onSubmit: () => form.submit(),
    onDismiss: () => { vm.creating.value = false; },
  }, () => {
    TextField({
      label: stringResource("event_form_title"), name: "event-title", required: true, maxLength: EVENT_LIMITS.title, autocomplete: "off",
      value: title, onValueChange: (v) => form.edit({ title: v }), error: fieldError(errors, "title"),
    });
    DateTexts(() => {
      StartField(vm);
      Checkbox({ label: stringResource("event_form_has_end"), checked: hasEnd, onCheckedChange: (on) => setEnd(vm, on) });
      if (hasEnd) EndField(vm);
    });
    TextField({
      label: stringResource("event_form_place"), name: "event-place", required: true, maxLength: EVENT_LIMITS.place, autocomplete: "off",
      value: place, onValueChange: (v) => form.edit({ place: v }), error: fieldError(errors, "place"),
    });
    TextArea({
      label: stringResource("event_form_description"), rows: 4, maxLength: EVENT_LIMITS.description,
      value: description, onValueChange: (v) => form.edit({ description: v }), error: fieldError(errors, "description"),
    });
  });
};

const setEnd = ({ form }: EventsViewModel, hasEnd: boolean) => {
  const { startsAt, endsAt } = form.values.value;
  form.edit({ hasEnd, endsAt: endsAt ?? (startsAt && plusMinutes(startsAt, USUAL_MINUTES)) });
};

const StartField = ({ form }: EventsViewModel) => {
  const today = rememberToday().value;
  DateTimePickerField({
    label: stringResource("event_form_start"), name: "event-start", required: true, showTimeZone: true,
    // Earlier today is still possible in the field; the form says what is wrong with it.
    min: today ? localDateTime(today, "00:00") : undefined,
    value: form.values.value.startsAt, onValueChange: (startsAt) => form.edit({ startsAt }), error: fieldError(form.errors.value, "startsAt"),
  });
};

const EndField = ({ form }: EventsViewModel) => {
  const { startsAt, endsAt } = form.values.value;
  DateTimePickerField({
    label: stringResource("event_form_end"), name: "event-end", required: true, showTimeZone: true,
    min: startsAt ? localDateTime(dateOf(startsAt), "00:00") : undefined,
    value: endsAt, onValueChange: (value) => form.edit({ endsAt: value }), error: fieldError(form.errors.value, "endsAt"),
  });
};
