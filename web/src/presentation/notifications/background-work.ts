import { DisposableEffect, LocalRouter, rememberLocale, rememberUpdatedState, type State } from "compose-typescript";
import { rememberAppBadge, rememberAppUpdate } from "compose-typescript/pwa";
import type { Message, Notification } from "rukun-contract";
import type { PushRepository } from "../../domain/notifications/push-repository.ts";
import { getString } from "../../resources/notifications/strings.ts";
import { alertOf } from "../messages/message-alert.ts";
import type { MessageStore } from "../messages/message-store.ts";
import { messages } from "../shell/locals.ts";
import type { AlertCenter } from "./alerts/alert-center.ts";
import { AlertPresenter } from "./alerts/alert-presenter.ts";
import { PushConnection } from "./alerts/push-connection.ts";
import type { TabTurn } from "./alerts/tab-turn.ts";
import type { BackgroundTasks } from "./background-tasks.ts";
import { KeepInSync } from "./live-store.ts";
import type { NotificationStore } from "./notification-store.ts";
import { topicOf } from "../../domain/notifications/alert-settings.ts";
import { notificationText } from "./notification-text.ts";
import type { UnreadCountsStore } from "./unread-counts-store.ts";

/** Long enough to be noticed. Afterwards the notifications page still offers the new version. */
const UPDATE_SHOWN_MS = 15_000;

export interface BackgroundWorkProps {
  tasks: BackgroundTasks;
  chats: MessageStore;
  store: NotificationStore;
  counts: UnreadCountsStore;
  alerts: AlertCenter;
  push: PushRepository;
  turn: TabTurn;
  /** Whether the notifications menu is open. */
  popup: State<boolean>;
  userId: number;
}
/** Goes on behind every page. Shows nothing itself. */
export const BackgroundWork = (p: BackgroundWorkProps) => {
  const { messages: chats, notifications } = p.counts.current.value;
  // Also while no chat is on the page: whoever opens one later has to get what was missed.
  KeepInSync(p.chats);
  KeepInSync(p.store);
  AlertPresenter({ alerts: p.alerts, turn: p.turn });
  PushConnection({ alerts: p.alerts, push: p.push, userId: p.userId });
  rememberAppBadge(chats + notifications);
  UpdateNotice();
  // Last, so that news from before all this was there finds everything ready.
  Arrivals(p);
};

const UpdateNotice = () => {
  const update = rememberAppUpdate();
  const locale = rememberLocale();
  const { isReady } = update;
  DisposableEffect(isReady, () => {
    if (isReady) messages.show({ text: getString(locale, "update_ready"), action: { label: getString(locale, "update_apply"), onClick: () => void update.apply() } }, UPDATE_SHOWN_MS);
  });
};

/** Tells about everything that comes in: with a short message on the page, and through the system. */
const Arrivals = ({ tasks, chats, store, alerts, popup, userId }: BackgroundWorkProps) => {
  const router = rememberUpdatedState(LocalRouter.current);
  const locale = rememberUpdatedState(rememberLocale());

  const announceMessage = async (message: Message) => {
    if (message.senderId === userId) return;
    const conversation = await chats.find(message.conversationId).catch(() => null);
    if (conversation) await alerts.announce({ ...alertOf(message, conversation, locale.value), isOnPage: () => chats.isOpen(conversation.id) });
  };
  const announceNotification = (n: Notification) => {
    const text = notificationText(locale.value, n);
    void alerts.announce({
      id: `notification-${n.id}-${n.createdAt}`, tag: `${n.kind}-${n.href}`, topic: topicOf(n.kind), title: n.actor.name, body: text, iconUrl: n.actor.avatarUrl, href: n.href, hasSound: false,
    });
    // The open menu already shows it.
    if (popup.value) return;
    messages.show({
      text,
      action: {
        label: getString(locale.value, "open"),
        onClick: () => {
          store.read(n);
          router.value.navigate(router.value.href(n.href));
        },
      },
    });
  };
  DisposableEffect(tasks, () => {
    /** Ids only go up, so a message that comes twice is announced once. */
    let latest = 0;
    return tasks.listen((arrival) => {
      if (arrival.type === "notification.new") return announceNotification(arrival.notification);
      if (arrival.message.id <= latest) return;
      latest = arrival.message.id;
      void announceMessage(arrival.message);
    });
  });
};
