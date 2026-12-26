import { Arrangement, Column, Icon, LaunchedEffect, Modifier, key, lazyComposable, visibleIn } from "compose-typescript";
import { FloatingActionButton, Text } from "compose-typescript/ui";
import { EVENT_FILTERS, type EventFilter, type EventRepository } from "../../../domain/communities/events/event.ts";
import { stringResource } from "../../../resources/communities/events/strings.ts";
import { ActionButton } from "../../shared/buttons.ts";
import { SidebarPage } from "../../shared/columns.ts";
import { Icons } from "../../shared/icons.ts";
import { PagedItems } from "../../shared/paged-items.ts";
import { EmptyState, ErrorNotice, RowSkeletons } from "../../shared/states.ts";
import { PageAction } from "../../shell/page-action.ts";
import { Type } from "../../theme/theme.ts";
import { CardPlaceholders } from "../card-placeholders.ts";
import { DialogMissing, OnceOpened, preloadOnIntent } from "../../shared/on-demand.ts";
import { SideColumn, SideLink, SideList } from "../side-menu.ts";
import { EventCard, EventCardSkeleton } from "./event-card.ts";
import type { EventsViewModel } from "./events-view-model.ts";

const CALENDAR_ICON = ["M4 6h16v14H4z", "M4 10h16", "M8 3v4", "M16 3v4", "M8 14h.01", "M12 14h.01", "M16 14h.01", "M8 17h.01", "M12 17h.01"];
const FILTER_ICONS = { upcoming: Icons.calendar, mine: Icons.check, past: Icons.bookmark };

const CreateEventDialog = lazyComposable(() => import("./create-event-dialog.ts").then((m) => m.CreateEventDialog), { error: DialogMissing });
const EventCalendar = lazyComposable(() => import("./calendar/event-calendar.ts").then((m) => m.EventCalendar), {
  placeholder: () => RowSkeletons(), error: (_, retry) => ErrorNotice(retry),
});

const EventsBetween = lazyComposable(() => import("./calendar/events-between.ts").then((m) => m.EventsBetween), {
  placeholder: () => RowSkeletons(), error: (_, retry) => ErrorNotice(retry),
});

/** One of the lists, a month of events in a calendar, or those between two dates. */
export type EventView = EventFilter | "calendar" | "dates";

export const EventsScreen = (vm: EventsViewModel, view: EventView, events: EventRepository) => {
  const createLabel = stringResource("events_create");
  PageAction(() => FloatingActionButton({ contentDescription: createLabel, onClick: () => vm.startCreating(), modifier: preloadOnIntent(CreateEventDialog) }, () => Icon(Icons.plus, { size: 26 })));
  SidebarPage(() => {
    SideColumn(stringResource("events_title"), () => {
      ActionButton({
        label: stringResource("events_create"), icon: Icons.plus, tone: "soft", onClick: () => vm.startCreating(),
        // Smaller screens have it in the corner.
        modifier: visibleIn({ from: "lg", display: "inline-flex" }).fillMaxWidth().then(preloadOnIntent(CreateEventDialog)),
      });
      SideList(stringResource("events_menu"), () => {
        for (const f of EVENT_FILTERS) {
          key(f, () => SideLink({ href: `/events?filter=${f}`, label: stringResource(`events_${f}`), icon: FILTER_ICONS[f], selected: f === view }));
        }
        SideLink({ href: "/events?view=calendar", label: stringResource("events_calendar"), icon: CALENDAR_ICON, selected: view === "calendar" });
        SideLink({ href: "/events?view=dates", label: stringResource("events_dates"), icon: Icons.search, selected: view === "dates" });
      });
    });
  }, () => {
    if (view === "calendar") EventCalendar(events);
    else if (view === "dates") EventsBetween(events);
    else EventList(vm);
  });
  OnceOpened(vm.creating.value, () => CreateEventDialog(vm));
};

const COLUMNS = { base: 1, sm: 2, xl: 3 };
const GAP = 16;

const EventList = (vm: EventsViewModel) => {
  const { filter, events } = vm.list.value;
  // Not before it is shown: the page can also open with the calendar.
  LaunchedEffect(events, () => { if (!events.hasLoaded) events.refresh(); });
  Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(16) }, () => {
    Text(stringResource(`events_${filter}`), { as: "h2", style: Type.section });
    // Another filter starts empty, instead of keeping the old cards for a moment.
    key(filter, () => PagedItems({
      pager: events, label: stringResource(`events_${filter}`), columns: COLUMNS, gap: GAP,
      loading: () => CardPlaceholders({ columns: COLUMNS, gap: GAP }, EventCardSkeleton),
      empty: () => EmptyState({
        title: stringResource(`events_empty_${filter}`), icon: "calendar",
        ...(filter !== "past" && {
          body: stringResource("events_empty_body"),
          action: { label: stringResource("events_create"), onClick: () => vm.startCreating() },
        }),
      }),
    }, (event) => EventCard(event, event.isCancelled || Date.parse(event.startsAt) < Date.now() ? undefined : (response) => vm.respond(event, response))));
  });
};
