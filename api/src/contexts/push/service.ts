import { createHash } from "node:crypto";
import type { PushPayload } from "rukun-contract";
import type { PushConfig } from "../../config.ts";
import type { AppEvent } from "../../shared/app-events.ts";
import { ValidationFailed } from "../../shared/http/errors.ts";
import type { RealtimeHub } from "../../shared/realtime/hub.ts";
import type { Counts } from "../notifications/counts.ts";
import { isLanguage, messagePayload, notificationPayload, type PushContent } from "./content.ts";
import { encryptPayload } from "./encryption.ts";
import { parseEndpoint } from "./endpoints.ts";
import type { Queue } from "./queue.ts";
import type { PushRepository, Subscription } from "./repository.ts";
import type { PushTransport } from "./transport.ts";
import { createVapidSigner, loadVapidKeys, type VapidKeys } from "./vapid.ts";

/** Someone rarely uses more browsers than this. The oldest make room for new ones. */
const MAX_DEVICES = 10;
/** How long a push service keeps trying to reach a phone that is off. */
const LIFETIME_SECONDS = 24 * 60 * 60;

interface Dependencies {
  repository: PushRepository;
  realtime: Pick<RealtimeHub, "isWatching">;
  counts: Pick<Counts, "of">;
  config: PushConfig;
  send: PushTransport;
  enqueue: Queue;
  now: () => number;
}

const decode = (value: unknown, bytes: number): Buffer | null => {
  if (typeof value !== "string" || !/^[\w-]+=*$/.test(value)) return null;
  const decoded = Buffer.from(value, "base64url");
  return decoded.length === bytes ? decoded : null;
};
const isUsable = (p256dh: Buffer, auth: Buffer): boolean => {
  try {
    encryptPayload(Buffer.of(0), { p256dh, auth });
    return true;
  } catch {
    return false; // not a point on the curve
  }
};

export const createPushService = ({ repository, realtime, counts, config, send, enqueue, now }: Dependencies) => {
  let loaded: { keys: VapidKeys; authorize: (endpoint: string) => string } | undefined;
  /** Made on first use, so a server nobody subscribes to never writes a key file. */
  const vapid = () => {
    if (loaded) return loaded;
    const keys = loadVapidKeys(config);
    return (loaded = { keys, authorize: createVapidSigner(keys, config.subject, now) });
  };

  const deliver = async ({ userId, endpoint, p256dh, auth }: Subscription, content: PushContent, urgency: "high" | "normal"): Promise<void> => {
    // The list of allowed services may have become shorter since the browser subscribed.
    if (!parseEndpoint(endpoint, config.hosts)) return;
    const { messages, notifications } = counts.of(userId);
    const payload: PushPayload = { ...content, badgeCount: messages + notifications };
    const body = encryptPayload(Buffer.from(JSON.stringify(payload)), { p256dh: Buffer.from(p256dh, "base64url"), auth: Buffer.from(auth, "base64url") });
    const status = await send({
      endpoint, body,
      headers: {
        "Authorization": vapid().authorize(endpoint),
        "Content-Type": "application/octet-stream",
        "Content-Encoding": "aes128gcm",
        "TTL": String(LIFETIME_SECONDS),
        "Urgency": urgency,
        // While the phone is off, a newer message about the same thing replaces the waiting one.
        "Topic": createHash("sha256").update(payload.tag).digest("base64url").slice(0, 32),
      },
    });
    if (status === 404 || status === 410) repository.removeEndpoint(endpoint);
    else if (status >= 300) throw new Error(`${new URL(endpoint).host} answered ${status}`);
  };

  /** Everyone with a visible tab already sees it there. */
  const devicesOf = (userIds: number[]): Subscription[] => {
    const away = userIds.filter((id) => !realtime.isWatching(id));
    return away.length ? repository.of(away, now()) : [];
  };

  return {
    publicKey: (): string => vapid().keys.publicKey,
    subscribe: (userId: number, sessionHash: string, input: Record<string, unknown>): void => {
      const endpoint = parseEndpoint(input.endpoint, config.hosts);
      if (!endpoint) throw new ValidationFailed({ endpoint: input.endpoint == null ? "required" : "invalid" });
      const keys = (input.keys ?? {}) as Record<string, unknown>;
      const [p256dh, auth] = [decode(keys.p256dh, 65), decode(keys.auth, 16)];
      if (p256dh?.[0] !== 4 || !auth || !isUsable(p256dh, auth)) throw new ValidationFailed({ keys: input.keys == null ? "required" : "invalid" });
      if (input.language !== undefined && !isLanguage(input.language)) throw new ValidationFailed({ language: "invalid" });
      const isSaved = repository.save({ userId, sessionHash, language: input.language ?? null, endpoint, p256dh: p256dh.toString("base64url"), auth: auth.toString("base64url") }, MAX_DEVICES);
      if (!isSaved) throw new ValidationFailed({ endpoint: "taken" });
    },
    unsubscribe: (userId: number, input: Record<string, unknown>): void => {
      if (typeof input.endpoint !== "string") throw new ValidationFailed({ endpoint: "required" });
      if (URL.canParse(input.endpoint)) repository.removeOwn(userId, new URL(input.endpoint).href);
    },

    /** Both read the content only when it is about to be sent, so what was deleted, hidden, or read meanwhile stays out. */
    announceMessage: ({ messageId, receiverIds }: Extract<AppEvent, { type: "message.sent" }>): void =>
      enqueue(async () => {
        const devices = devicesOf(receiverIds);
        const message = devices.length ? repository.message(messageId) : null;
        if (!message) return;
        const unread = repository.unreadReceivers(messageId);
        for (const device of devices) if (unread.has(device.userId)) enqueue(() => deliver(device, messagePayload(message, device.language), "high"));
      }),
    announceNotification: ({ userId, read }: Extract<AppEvent, { type: "notification.created" }>): void =>
      enqueue(async () => {
        const devices = devicesOf([userId]);
        const notification = devices.length ? read() : null;
        if (!notification) return;
        for (const device of devices) enqueue(() => deliver(device, notificationPayload(notification, device.language), "normal"));
      }),
  };
};
export type PushService = ReturnType<typeof createPushService>;
