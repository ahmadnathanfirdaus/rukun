import { ViewModel, type UiState } from "compose-typescript";
import { dateOf, localDateTime, localDateTimeAt, plusMonths, startOfMonth, systemTimeZone, toInstant, type LocalDate } from "compose-typescript/date";
import type { EventSummary } from "rukun-contract";
import type { EventRepository } from "../../../../domain/communities/events/event.ts";
import { Loaded } from "../../loaded.ts";

/** The day an event starts on, for the viewer. */
export const dayOf = (event: EventSummary): LocalDate => dateOf(localDateTimeAt(event.startsAt, systemTimeZone()));

/** Events by month. Months that were looked at stay, so going back and forth does not load them again. */
export class EventCalendarViewModel extends ViewModel {
  private readonly months = new Map<LocalDate, Loaded<EventSummary[]>>();

  constructor(private readonly events: EventRepository) {
    super();
  }

  /** `date` is any day of the month. */
  month(date: LocalDate): UiState<EventSummary[]> {
    return this.loaded(date).state.value;
  }
  retry(date: LocalDate): void {
    this.loaded(date).refresh();
  }

  private loaded(date: LocalDate): Loaded<EventSummary[]> {
    const first = startOfMonth(date);
    let month = this.months.get(first);
    if (!month) {
      const at = (day: LocalDate) => toInstant(localDateTime(day, "00:00"), systemTimeZone());
      month = new Loaded(this.viewModelScope, (signal) => this.events.between(at(first), at(plusMonths(first, 1)), signal));
      this.months.set(first, month);
    }
    return month;
  }
}
