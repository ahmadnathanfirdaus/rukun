import { clearStoredData, setAppBadge } from "compose-typescript/pwa";
import type { PushRepository } from "../../../domain/notifications/push-repository.ts";

const unsubscribe = async (push: Pick<PushRepository, "remove">): Promise<void> => {
  const worker = await navigator.serviceWorker?.getRegistration();
  const subscription = await worker?.pushManager?.getSubscription();
  if (!subscription) return;
  // One of the two is enough to end it, so neither waits for the other to succeed.
  await Promise.allSettled([push.remove(subscription.endpoint), subscription.unsubscribe()]);
};

/** Leaves nothing of the person who signs out: no push messages, no stored answers, and no number on the icon. */
export const releaseBrowser = async (push: Pick<PushRepository, "remove">): Promise<void> => {
  await Promise.allSettled([unsubscribe(push), clearStoredData(), setAppBadge(0)]);
};
