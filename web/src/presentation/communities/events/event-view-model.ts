import { ViewModel, mutableStateOf, type State } from "compose-typescript";
import type { EventDetail, EventResponse } from "rukun-contract";
import { withResponse, type EventRepository } from "../../../domain/communities/events/event.ts";
import { Loaded } from "../loaded.ts";
import type { Notify } from "../notices.ts";
import { OptimisticUpdates } from "../optimistic-updates.ts";

interface Answer {
  response: EventResponse;
  guests: number;
}

/** One event page. The event is null when it does not exist. */
export class EventViewModel extends ViewModel {
  readonly event: Loaded<EventDetail | null>;
  readonly confirmingCancel = mutableStateOf(false);
  private readonly isCancelling = mutableStateOf(false);
  private readonly responses: OptimisticUpdates<EventDetail, Answer>;

  constructor(private readonly events: EventRepository, id: number, private readonly notify: Notify) {
    super();
    this.event = new Loaded(this.viewModelScope, async (signal) => (Number.isSafeInteger(id) ? events.find(id, signal) : null));
    this.responses = new OptimisticUpdates({
      preview: (event, { response, guests }) => withResponse(event, response, guests),
      send: async (event, { response, guests }) => ({ ...event, ...(await events.respond(event.id, response, guests)) }),
      show: (event) => this.event.update(() => event),
      onFailed: () => notify("action_failed"),
    });
  }

  respond(event: EventDetail, response: EventResponse, guests = 0): void {
    this.responses.apply(event, { response, guests });
  }

  get cancelling(): State<boolean> { return this.isCancelling; }
  /** Not optimistic: many people hear about it, so the question stays until the server has done it. */
  cancel(event: EventDetail): void {
    if (this.isCancelling.value) return;
    this.isCancelling.value = true;
    this.viewModelScope.launch(async (signal) => {
      const cancelled = await this.events.cancel(event.id).catch(() => null);
      if (signal.aborted) return;
      this.isCancelling.value = false;
      this.confirmingCancel.value = false;
      if (cancelled) this.event.update(() => cancelled);
      this.notify(cancelled ? "event_was_cancelled" : "action_failed");
    });
  }
}
