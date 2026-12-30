import { DisposableEffect, LocalRouter, remember, rememberUpdatedState } from "compose-typescript";
import { rememberSoundEffects } from "compose-typescript/audio";
import { rememberNotifications } from "compose-typescript/device";
import type { AlertCenter } from "./alert-center.ts";
import { createMessageSound } from "./message-sound.ts";
import type { TabTurn } from "./tab-turn.ts";

/** Those that the service worker showed while no page was in view. */
const closePushed = async (): Promise<void> => {
  const worker = await navigator.serviceWorker?.getRegistration().catch(() => undefined);
  for (const notification of (await worker?.getNotifications?.()) ?? []) notification.close();
};

/** Connects the alerts to this browser. Shows nothing on the page. Use it once. */
export const AlertPresenter = ({ alerts, turn }: { alerts: AlertCenter; turn: TabTurn }) => {
  const router = rememberUpdatedState(LocalRouter.current);
  const notifications = rememberNotifications();
  const sounds = rememberSoundEffects({ message: remember(createMessageSound) });
  /** What this tab has shown and nobody has looked at yet. */
  const shown = remember(() => new Set<string>());

  DisposableEffect(turn, () => turn.join());
  DisposableEffect(alerts, notifications, sounds, () => alerts.connect({
    show: async ({ title, body, iconUrl, tag, href }) => {
      const url = router.value.href(href);
      const isShown = await notifications.show({ title, body, icon: iconUrl, tag, href: url, onClick: () => router.value.navigate(url) });
      if (isShown) shown.add(tag);
      return isShown;
    },
    playSound: () => sounds.play("message"),
  }));
  // Whoever is back on the page does not need them any more.
  DisposableEffect(notifications, () => {
    const clear = () => {
      const isVisible = document.visibilityState === "visible";
      alerts.visibilityChanged(isVisible);
      if (!isVisible) return;
      for (const tag of shown) void notifications.close(tag);
      shown.clear();
      void closePushed();
    };
    clear();
    document.addEventListener("visibilitychange", clear);
    return () => document.removeEventListener("visibilitychange", clear);
  });
};
