import { Pager, ViewModel, mutableStateOf, type PagingSource, type State } from "compose-typescript";
import type { EventDetail, EventResponse, EventSummary } from "rukun-contract";
import {
  toNewEvent, validateEventDraft, withResponse, type EventDraft, type EventFilter, type EventRepository,
} from "../../../domain/communities/events/event.ts";
import { FormState } from "../form-state.ts";
import type { Notify } from "../notices.ts";
import { OptimisticUpdates } from "../optimistic-updates.ts";

const EMPTY: EventDraft = { title: "", description: "", place: "", startsAt: null, hasEnd: false, endsAt: null };

/** The filter comes along, because a list with another filter has to start empty. */
interface FilteredEvents {
  filter: EventFilter;
  events: Pager<EventSummary>;
}

/** One of the event lists, and the form for a new event. */
export class EventsViewModel extends ViewModel {
  readonly creating = mutableStateOf(false);
  readonly form: FormState<EventDraft, EventDetail>;
  private readonly shown;
  private readonly responses: OptimisticUpdates<EventSummary, EventResponse>;

  constructor(
    private readonly events: EventRepository,
    filter: EventFilter,
    notify: Notify,
    onCreated: (event: EventDetail) => void,
  ) {
    super();
    this.shown = mutableStateOf(this.listOf(filter));
    this.form = new FormState(this.viewModelScope, {
      initial: EMPTY,
      validate: (draft) => validateEventDraft(draft, Date.now()),
      save: (draft) => events.create(toNewEvent(draft)),
      onSaved: onCreated,
      notify,
    });
    this.responses = new OptimisticUpdates({
      preview: withResponse,
      send: (event, response) => events.respond(event.id, response),
      show: (event) => this.shown.value.events.update(event.id, () => event),
      onFailed: () => notify("action_failed"),
    });
  }

  get list(): State<FilteredEvents> { return this.shown; }

  /** Follows the filter in the address. */
  showFilter(filter: EventFilter): void {
    if (filter !== this.shown.value.filter) this.shown.value = this.listOf(filter);
  }
  respond(event: EventSummary, response: EventResponse): void {
    this.responses.apply(event, response);
  }
  startCreating(): void {
    this.form.reset();
    this.creating.value = true;
  }

  private listOf(filter: EventFilter): FilteredEvents {
    const source: PagingSource<EventSummary> = (cursor, signal) => this.events.list(filter, cursor, signal);
    return { filter, events: new Pager({ scope: this.viewModelScope, source, itemKey: (e) => e.id, autoStart: false }) };
  }
}
