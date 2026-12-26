import { LaunchedEffect, rememberQuery, rememberViewModel, type PageMetaBuilder } from "compose-typescript";
import { events } from "../../../di/communities.ts";
import { parseEventFilter } from "../../../domain/communities/events/event.ts";
import { getString } from "../../../resources/communities/events/strings.ts";
import { EventsScreen, type EventView } from "../../communities/events/events-screen.ts";
import { EventsViewModel } from "../../communities/events/events-view-model.ts";
import { rememberNavigate } from "../../communities/navigation.ts";
import { rememberNotify } from "../../communities/notices.ts";

export const meta: PageMetaBuilder = ({ locale }) => ({ title: `${getString(locale, "events_title")} | Rukun` });

const EventsPage = () => {
  const navigate = rememberNavigate();
  const notify = rememberNotify();
  const filter = parseEventFilter(rememberQuery("filter"));
  const asked = rememberQuery("view");
  const view: EventView = asked === "calendar" || asked === "dates" ? asked : filter;
  const vm = rememberViewModel(() => new EventsViewModel(events, filter, notify, (event) => navigate(`/events/${event.id}`)));
  LaunchedEffect(filter, () => vm.showFilter(filter));
  EventsScreen(vm, view, events);
};
export default EventsPage;
