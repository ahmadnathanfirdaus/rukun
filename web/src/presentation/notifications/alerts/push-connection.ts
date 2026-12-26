import { DisposableEffect, rememberLocale } from "compose-typescript";
import { rememberPermissionState } from "compose-typescript/permissions";
import { rememberPushSubscription } from "compose-typescript/pwa";
import type { Language } from "rukun-contract";
import type { PushRepository } from "../../../domain/notifications/push-repository.ts";
import type { AlertCenter } from "./alert-center.ts";

export interface PushConnectionProps {
  alerts: AlertCenter;
  push: PushRepository;
  userId: number;
}
/** Keeps the subscription of this browser and the server in step. Shows nothing; the settings are in SystemNotificationCard. */
export const PushConnection = ({ alerts, push: repository, userId }: PushConnectionProps) => {
  const permission = rememberPermissionState("notifications");
  const language = rememberLocale() as Language;
  const push = rememberPushSubscription({
    // The server writes in the language of the subscription, so another language means saving again, like another person.
    publicKey: () => repository.publicKey(), owner: `${userId} ${language}`,
    save: ({ endpoint, keys }) => repository.save({ endpoint: endpoint!, keys: { p256dh: keys!.p256dh, auth: keys!.auth }, language }),
    remove: ({ endpoint }) => repository.remove(endpoint!),
  });
  const { hasSystemNotifications, pushUserId } = alerts.settings.value;
  DisposableEffect(alerts, push, () => alerts.connectPush(push));

  // Signing out ends the subscription. The same person gets it back at the next sign-in, and so does whoever turned on
  // notifications before there were push messages. The browser asks nothing, because it already has the permission.
  const isWanted = hasSystemNotifications && permission.isGranted && (pushUserId === null || pushUserId === userId);
  const isMissing = push.isSupported && !push.isSubscribed && !push.isBusy && !push.error;
  DisposableEffect(isWanted && isMissing, () => {
    if (isWanted && isMissing) void push.subscribe();
  });
  const isSubscribed = push.isSubscribed && isWanted;
  DisposableEffect(isSubscribed, () => {
    if (isSubscribed) alerts.change({ pushUserId: userId });
  });
};
