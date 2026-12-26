import { Alignment, Arrangement, Column, Icon, Modifier, Row, rememberLocale, type Content } from "compose-typescript";
import { AlertDialog, Colors, Skeleton, Text } from "compose-typescript/ui";
import type { EventDetail } from "rukun-contract";
import { canAnswer } from "../../../domain/communities/events/event.ts";
import { stringResource } from "../../../resources/communities/events/strings.ts";
import { AvatarLink, PersonLink } from "../../shared/avatar.ts";
import { ActionButton } from "../../shared/buttons.ts";
import { Card } from "../../shared/card.ts";
import { Icons } from "../../shared/icons.ts";
import { EmptyState, ErrorNotice, PostSkeletons } from "../../shared/states.ts";
import { rememberMe } from "../../shell/locals.ts";
import { Type } from "../../theme/theme.ts";
import { contentBand, headerBand } from "../bands.ts";
import { formatSpan, viewerTimeZone } from "../dates.ts";
import { FriendStack } from "../friend-stack.ts";
import { rememberNavigate } from "../navigation.ts";
import { PageCover } from "../page-cover.ts";
import { ShareActions } from "../share-actions.ts";
import { DateBadge } from "./date-badge.ts";
import { CancelledLabel, EventCounts } from "./event-card.ts";
import type { EventViewModel } from "./event-view-model.ts";
import { ResponseButtons } from "./response-buttons.ts";
import { TitleOf } from "../../shared/page-title.ts";

export const EventScreen = (vm: EventViewModel) => {
  const state = vm.event.state.value;
  if (state.status === "loading") return EventSkeleton();
  if (state.status === "error") return ErrorNotice(() => vm.event.refresh());
  if (!state.data) return MissingEvent();
  EventContent(vm, state.data);
};

const EventContent = (vm: EventViewModel, event: EventDetail) => {
  const isOpen = canAnswer(event, Date.now());
  TitleOf(event.title);
  Column({ modifier: Modifier.fillMaxWidth() }, () => {
    PageCover(event.coverUrl);
    Row({
      as: "header", wrap: true, modifier: headerBand.css({ "padding-block": "16px" }),
      horizontalArrangement: Arrangement.spacedBy(16), verticalAlignment: Alignment.CenterVertically,
    }, () => {
      DateBadge(event.startsAt);
      Column({ modifier: Modifier.css({ flex: "1 1 220px", "min-width": "0" }), verticalArrangement: Arrangement.spacedBy(4) }, () => {
        Text(event.title, { as: "h1", style: Type.page });
        if (event.isCancelled) CancelledLabel();
        EventCounts(event);
      });
      Column({ modifier: Modifier.css({ flex: "0 1 320px" }) }, () => {
        if (isOpen) ResponseButtons(event, (response) => vm.respond(event, response));
        else Text(stringResource(event.isCancelled ? "event_cancelled_note" : "event_over"), { style: Type.body, color: Colors.muted });
      });
    });
    Column({ modifier: contentBand.lg((m) => m.css({ "flex-direction": "row" })), verticalArrangement: Arrangement.spacedBy(16) }, () => {
      EventFacts(vm, event, isOpen);
      FriendsGoing(event);
    });
  });
};

const EventFacts = (vm: EventViewModel, event: EventDetail, isOpen: boolean) => {
  const locale = rememberLocale();
  const isHost = event.host.id === rememberMe().id;
  Card(() => {
    Text(stringResource("event_details"), { as: "h2", style: Type.title });
    Fact(Icons.calendar, stringResource("event_when"), () => Column({ modifier: Modifier.weight(1) }, () => {
      Text(formatSpan(event.startsAt, event.endsAt, locale), { style: Type.strong });
      Text(stringResource("event_time_zone", viewerTimeZone(event.startsAt, locale)), { style: Type.small, color: Colors.muted });
    }));
    Fact(Icons.pin, stringResource("event_where"), () => Text(event.place, { style: Type.strong }));
    Text(event.description || stringResource("event_no_description"), {
      as: "p", style: Type.body, color: event.description ? undefined : Colors.muted, modifier: Modifier.css({ "white-space": "pre-line" }),
    });
    Row({ verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(12) }, () => {
      AvatarLink(event.host, { size: 44, showOnline: true });
      Column(() => {
        Text(stringResource("event_host"), { style: Type.small, color: Colors.muted });
        PersonLink(event.host);
      });
    });
    ShareActions({ title: event.title, path: `/events/${event.id}` });
    if (isHost && isOpen) CancelEvent(vm, event);
  }, Modifier.lg((m) => m.css({ flex: "1 1 0" })));
};

/** For the host. */
const CancelEvent = (vm: EventViewModel, event: EventDetail) => {
  const { confirmingCancel } = vm;
  Row(() => ActionButton({ label: stringResource("event_cancel"), icon: Icons.close, onClick: () => { confirmingCancel.value = true; } }));
  AlertDialog({
    open: confirmingCancel.value, destructive: true, pending: vm.cancelling.value,
    title: stringResource("event_cancel_title", event.title), text: stringResource("event_cancel_body"),
    confirmLabel: stringResource("event_cancel"), dismissLabel: stringResource("event_cancel_keep"),
    onDismissRequest: () => { confirmingCancel.value = false; }, onConfirm: () => vm.cancel(event),
  });
};

const Fact = (icon: string | string[], label: string, value: Content) => {
  Row({ horizontalArrangement: Arrangement.spacedBy(12), verticalAlignment: Alignment.CenterVertically }, () => {
    Icon(icon, { size: 22, contentDescription: label, modifier: Modifier.color(Colors.muted) });
    value();
  });
};

const FriendsGoing = (event: EventDetail) => {
  Card(() => {
    Text(stringResource("event_friends"), { as: "h2", style: Type.title });
    if (event.friendsGoing.length) FriendStack(event.friendsGoing);
    else Text(stringResource("event_no_friends"), { as: "p", style: Type.body, color: Colors.muted });
  }, Modifier.lg((m) => m.css({ flex: "0 0 340px", "align-self": "flex-start" })));
};

const MissingEvent = () => {
  const navigate = rememberNavigate();
  EmptyState({
    as: "h1", title: stringResource("event_missing"), body: stringResource("event_missing_body"), icon: "calendar",
    action: { label: stringResource("event_back"), onClick: () => navigate("/events") },
  });
};

const EventSkeleton = () => {
  Column({ modifier: contentBand, verticalArrangement: Arrangement.spacedBy(16) }, () => {
    Skeleton({ height: "min(350px, 37vw)" });
    Skeleton({ width: "min(100%, 320px)", height: 28 });
    PostSkeletons(1);
  });
};
