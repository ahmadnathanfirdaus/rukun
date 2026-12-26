import {
  Arrangement, Column, DisposableEffect, Element, Modifier, Row, key, remember, rememberDelayedVisible, rememberLocale, rememberQuery,
  rememberViewModel, type UiState,
} from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import { DatePickerState, formatDate, localDateFromIso, rememberToday, startOfMonth, type LocalDate } from "compose-typescript/date";
import { DatePicker } from "compose-typescript/ui/date";
import type { EventSummary } from "rukun-contract";
import type { EventRepository } from "../../../../domain/communities/events/event.ts";
import { getString, stringResource } from "../../../../resources/communities/events/strings.ts";
import { ActionButton } from "../../../shared/buttons.ts";
import { Card } from "../../../shared/card.ts";
import { DateTexts } from "../../../shared/date-texts.ts";
import { ErrorNotice, RowSkeletons } from "../../../shared/states.ts";
import { Type } from "../../../theme/theme.ts";
import { rememberQueryChange } from "../../navigation.ts";
import { EventLine } from "../event-line.ts";
import { EventCalendarViewModel, dayOf } from "./event-calendar-view-model.ts";

const MAX_DOTS = 3;

/** A month of events: dots on the days that have any, and next to it those of the month or of one day. */
export const EventCalendar = (events: EventRepository) => {
  const vm = rememberViewModel(() => new EventCalendarViewModel(events));
  const today = rememberToday().value;
  const day = localDateFromIso(rememberQuery("day") ?? "");
  const month = localDateFromIso(`${rememberQuery("month") ?? ""}-01`) ?? (day && startOfMonth(day)) ?? (today && startOfMonth(today));
  if (!month) return;
  Month(vm, month, day?.startsWith(month.slice(0, 7)) ? day : null);
};

const Month = (vm: EventCalendarViewModel, month: LocalDate, day: LocalDate | null) => {
  const changeQuery = rememberQueryChange();
  const picker = remember(() => new DatePickerState({ initialMonth: month }));
  const shown = picker.displayedMonth;
  // Links and the back button move the calendar; its own arrows change the address.
  DisposableEffect(month, () => { picker.displayedMonth = month; });
  DisposableEffect(shown, () => { if (shown && shown !== month) changeQuery({ month: shown.slice(0, 7), day: null }); });

  const state = vm.month(month);
  const byDay = remember(state, () => groupByDay(state.status === "success" ? state.data : []));
  const locale = rememberLocale();
  const countText = (date: LocalDate): string | undefined => {
    const count = byDay.get(date)?.length;
    return count && (count === 1 ? getString(locale, "calendar_count_one") : getString(locale, "calendar_count", count)) || undefined;
  };

  Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(16) }, () => {
    Text(stringResource("events_calendar"), { as: "h2", style: Type.section });
    Element("div", { modifier: Modifier.fillMaxWidth().css({ display: "grid", gap: "16px", "align-items": "start" }).md((m) => m.css({ "grid-template-columns": "376px minmax(0, 1fr)" })) }, () => {
      Card(() => DateTexts(() => DatePicker({
        label: stringResource("calendar_label"), state: picker, value: day, dayHeight: 52,
        onValueChange: (date) => changeQuery({ month: date.slice(0, 7), day: date }),
        dayContent: (date) => Dots(byDay.get(date) ?? []), dayDescription: countText,
      })), Modifier.padding(12));
      Card(() => DayList({ vm, state, month, day, onWholeMonth: () => changeQuery({ day: null }) }));
    });
  });
};

const groupByDay = (events: readonly EventSummary[]): Map<LocalDate, EventSummary[]> => {
  const days = new Map<LocalDate, EventSummary[]>();
  for (const event of events) days.set(dayOf(event), [...(days.get(dayOf(event)) ?? []), event]);
  return days;
};

/** They take the color of the day, so they stay visible on the one that is chosen. */
const Dots = (events: readonly EventSummary[]) => {
  for (const event of events.slice(0, MAX_DOTS)) {
    key(event.id, () => Element("span", { modifier: Modifier.size(5).borderRadius(3).background("currentColor").alpha(event.isCancelled ? 0.4 : 1) }));
  }
};

interface DayListProps {
  vm: EventCalendarViewModel;
  state: UiState<EventSummary[]>;
  month: LocalDate;
  day: LocalDate | null;
  onWholeMonth: () => void;
}
const DayList = ({ vm, state, month, day, onWholeMonth }: DayListProps) => {
  const locale = rememberLocale();
  const showsLoading = rememberDelayedVisible(state.status === "loading").value;
  const title = day ? formatDate(day, locale, "full") : formatDate(month, locale, { month: "long", year: "numeric" });
  Element("h3", {}, () => Text(title, { style: Type.title, modifier: Modifier.attr("role", "status") }));
  if (state.status === "error") return ErrorNotice(() => vm.retry(month));
  if (state.status === "loading") {
    if (showsLoading) RowSkeletons(3);
    return;
  }
  const events = day ? state.data.filter((event) => dayOf(event) === day) : state.data;
  if (!events.length) Text(stringResource(day ? "calendar_day_empty" : "calendar_month_empty"), { as: "p", style: Type.body, color: Colors.muted });
  else {
    Element("ul", { modifier: Modifier.fillMaxWidth(), attrs: { "aria-label": title } }, () => {
      for (const event of events) key(event.id, () => Element("li", {}, () => EventLine(event)));
    });
  }
  if (day) Row(() => ActionButton({ label: stringResource("calendar_whole_month"), onClick: onWholeMonth }));
};
