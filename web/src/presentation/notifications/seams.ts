import { DisposableEffect, lazyComposable, mutableStateOf } from "compose-typescript";
import { background, unreadCounts } from "../../di/notifications.ts";
import { stringResource } from "../../resources/header/strings.ts";
import { Icons } from "../shared/icons.ts";
import { HeaderPopup, PanelPlaceholder } from "./header-popup.ts";
import { KeepInSync } from "./live-store.ts";
import { PartFailed } from "./part-failed.ts";
import { WhenIdle } from "./when-idle.ts";

const RETRY_MS = 30_000;

const Panel = lazyComposable(() => import("./parts/panel.ts"), { placeholder: PanelPlaceholder, error: PartFailed });
const Background = lazyComposable(() => import("./parts/background.ts"), { error: () => RetryQuietly() });

/** Nobody asked for this part, so its absence is not worth a message. */
const RetryQuietly = () => {
  DisposableEffect(true, () => {
    const timer = setInterval(() => void Background.preload(), RETRY_MS);
    return () => clearInterval(timer);
  });
};

/** Shared with the background, which stays quiet about what the open panel shows. */
const isOpen = mutableStateOf(false);

/** Header button with the unread count and the latest notifications. Owned by the messages feature. */
export const NotificationsMenu = () => {
  const unread = unreadCounts.current.value.notifications;
  KeepInSync(unreadCounts);
  HeaderPopup({
    icon: Icons.bell, title: stringResource("notifications"), isOpen, unread, preload: Panel.preload,
    buttonLabel: unread ? stringResource("notifications_unread", unread) : stringResource("notifications"),
  }, () => Panel({ popup: isOpen }));

  WhenIdle(background.start);
  if (background.isNeeded.value) Background({ popup: isOpen });
};
