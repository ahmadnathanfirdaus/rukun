import { Autocomplete, Checkbox, TextArea, TextField } from "compose-typescript/ui";
import { dateOf, localDateTime, plusMinutes, rememberToday } from "compose-typescript/date";
import { DateTimePickerField } from "compose-typescript/ui/date";
import { EVENT_LIMITS } from "../../../domain/communities/events/event.ts";
import { stringResource } from "../../../resources/communities/events/strings.ts";
import { DateTexts } from "../../shared/date-texts.ts";
import { FormDialog } from "../form-dialog.ts";
import type { EventsViewModel } from "./events-view-model.ts";

/** What the end starts out with, once the host wants to say one. */
const USUAL_MINUTES = 120;

export const CreateEventDialog = (vm: EventsViewModel) => {
  const { form } = vm;
  const { hasEnd } = form.values;
  FormDialog({
    open: vm.creating.value, title: stringResource("events_create"), submitLabel: stringResource("event_form_submit"), form,
    onDismiss: () => { vm.creating.value = false; },
  }, () => {
    TextField({ label: stringResource("event_form_title"), required: true, maxLength: EVENT_LIMITS.title, autocomplete: "off", ...form.field("title") });
    DateTexts(() => {
      StartField(vm);
      Checkbox({ label: stringResource("event_form_has_end"), checked: hasEnd, onCheckedChange: (on) => setEnd(vm, on) });
      if (hasEnd) EndField(vm);
    });
    PlaceField(vm);
    TextArea({ label: stringResource("event_form_description"), rows: 4, maxLength: EVENT_LIMITS.description, ...form.field("description") });
  });
};

/** Any text will do. The list saves typing where somebody meets again and again. */
const PlaceField = (vm: EventsViewModel) => {
  const { form } = vm;
  Autocomplete({
    label: stringResource("event_form_place"), required: true, maxLength: EVENT_LIMITS.place, autocomplete: "off",
    options: vm.knownPlaces, onSelect: (place) => form.set("place", place), ...form.field("place"),
  });
};

const setEnd = ({ form }: EventsViewModel, hasEnd: boolean) => {
  const { startsAt, endsAt } = form.values;
  form.set("hasEnd", hasEnd);
  form.set("endsAt", endsAt ?? (startsAt && plusMinutes(startsAt, USUAL_MINUTES)));
};

const StartField = ({ form }: EventsViewModel) => {
  const today = rememberToday().value;
  DateTimePickerField({
    label: stringResource("event_form_start"), required: true, showTimeZone: true,
    // Earlier today is still possible in the field; the form says what is wrong with it.
    min: today ? localDateTime(today, "00:00") : undefined, ...form.field("startsAt"),
  });
};

const EndField = ({ form }: EventsViewModel) => {
  const { startsAt } = form.values;
  DateTimePickerField({
    label: stringResource("event_form_end"), required: true, showTimeZone: true,
    min: startsAt ? localDateTime(dateOf(startsAt), "00:00") : undefined, ...form.field("endsAt"),
  });
};
