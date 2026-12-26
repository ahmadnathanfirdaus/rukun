import { rememberViewModel, type PageMetaBuilder, type PageProps } from "compose-typescript";
import { events } from "../../../di/communities.ts";
import { saveFile } from "../../../di/downloads.ts";
import { getString } from "../../../resources/communities/events/strings.ts";
import { EventScreen } from "../../communities/events/event-screen.ts";
import { EventViewModel } from "../../communities/events/event-view-model.ts";
import { rememberNotify } from "../../communities/notices.ts";

export const meta: PageMetaBuilder = ({ locale }) => ({ title: `${getString(locale, "events_title")} | Rukun` });

const EventPage = ({ params }: PageProps) => {
  const notify = rememberNotify();
  EventScreen(rememberViewModel(() => new EventViewModel(events, Number(params.id), notify)), saveFile);
};
export default EventPage;
