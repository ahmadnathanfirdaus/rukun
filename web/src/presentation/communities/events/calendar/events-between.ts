import {
  Arrangement, Column, Element, LaunchedEffect, Modifier, UiState, ViewModel, key, mutableStateOf, rememberLocale, rememberQuery, rememberViewModel, type Job, type State,
} from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import {
  dayOfWeek, daysBetween, localDateFromIso, localDateTime, plusDays, rememberToday, systemTimeZone, toInstant, type CompleteDateRange, type LocalDate,
} from "compose-typescript/date";
import { DateRangePicker } from "compose-typescript/ui/date";
import type { EventSummary } from "rukun-contract";
import { MAX_DAYS, type EventRepository } from "../../../../domain/communities/events/event.ts";
import { stringResource } from "../../../../resources/communities/events/strings.ts";
import { Card } from "../../../shared/card.ts";
import { DateTexts } from "../../../shared/date-texts.ts";
import { ErrorNotice, RowSkeletons } from "../../../shared/states.ts";
import { Type } from "../../../theme/theme.ts";
import { rememberQueryChange } from "../../navigation.ts";
import { EventLine } from "../event-line.ts";

/** Everything that starts on one of some days. */
class EventsBetweenViewModel extends ViewModel {
  private readonly found = mutableStateOf<UiState<EventSummary[]> | null>(null);
  private request: Job | null = null;

  constructor(private readonly events: EventRepository) {
    super();
  }
  /** null while no dates are chosen. */
  get state(): State<UiState<EventSummary[]> | null> { return this.found; }

  show(range: CompleteDateRange | null): void {
    this.request?.cancel();
    if (!range) {
      this.found.value = null;
      return;
    }
    const at = (day: LocalDate) => toInstant(localDateTime(day, "00:00"), systemTimeZone());
    this.found.value = UiState.loading;
    this.request = this.viewModelScope.launch(async (signal) => {
      try {
        const events = await this.events.between(at(range.start), at(plusDays(range.end, 1)), signal);
        if (!signal.aborted) this.found.value = UiState.success(events);
      } catch (error) {
        if (!signal.aborted) this.found.value = UiState.error(error);
      }
    });
  }
}

const daysIn = ({ start, end }: CompleteDateRange): number => daysBetween(start, end) + 1;

/** The next Saturday and Sunday, or the days of this weekend that are left. */
const weekendAfter = (today: LocalDate): CompleteDateRange => {
  const weekday = dayOfWeek(today);
  if (weekday === 7) return { start: today, end: today };
  const saturday = plusDays(today, 6 - weekday);
  return { start: saturday, end: plusDays(saturday, 1) };
};

/** For somebody who asks "what is on while I am there". The dates are in the address. */
export const EventsBetween = (events: EventRepository) => {
  const vm = rememberViewModel(() => new EventsBetweenViewModel(events));
  const changeQuery = rememberQueryChange();
  const today = rememberToday().value;
  const start = localDateFromIso(rememberQuery("from") ?? "");
  const end = localDateFromIso(rememberQuery("to") ?? "");
  const range = start && end && start <= end ? { start, end } : null;
  const isTooLong = range !== null && daysIn(range) > MAX_DAYS;
  LaunchedEffect(start, end, () => vm.show(isTooLong ? null : range));

  Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(16) }, () => {
    Text(stringResource("events_dates"), { as: "h2", style: Type.section });
    Element("div", { modifier: Modifier.fillMaxWidth().css({ display: "grid", gap: "16px", "align-items": "start" }).md((m) => m.css({ "grid-template-columns": "376px minmax(0, 1fr)" })) }, () => {
      Card(() => DateTexts(() => DateRangePicker({
        label: stringResource("dates_label"), value: { start, end }, min: today ?? undefined,
        onValueChange: (next) => changeQuery({ from: next.start, to: next.end }),
        presets: [
          { label: stringResource("dates_weekend"), rangeOf: weekendAfter },
          { label: stringResource("dates_week"), rangeOf: (day) => ({ start: day, end: plusDays(day, 6) }) },
          { label: stringResource("dates_month"), rangeOf: (day) => ({ start: day, end: plusDays(day, 29) }) },
        ],
      })), Modifier.padding(12));
      Card(() => Found(vm, range, isTooLong));
    });
  });
};

const Found = (vm: EventsBetweenViewModel, range: CompleteDateRange | null, isTooLong: boolean) => {
  const locale = rememberLocale();
  const state = vm.state.value;
  const title = range ? new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).formatRange(new Date(range.start), new Date(range.end)) : null;
  if (title) Text(title, { as: "h3", style: Type.title, modifier: Modifier.attr("role", "status") });
  if (!state) return Text(stringResource(isTooLong ? "dates_too_long" : "dates_start"), { as: "p", style: Type.body, color: isTooLong ? Colors.error : Colors.muted });
  if (state.status === "loading") return RowSkeletons(3);
  if (state.status === "error") return ErrorNotice(() => vm.show(range));
  if (!state.data.length) return Text(stringResource("dates_empty"), { as: "p", style: Type.body, color: Colors.muted });
  Element("ul", { modifier: Modifier.fillMaxWidth(), attrs: { "aria-label": title } }, () => {
    for (const event of state.data) key(event.id, () => Element("li", {}, () => EventLine(event)));
  });
};
