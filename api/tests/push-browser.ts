import { createDecipheriv, createECDH, hkdfSync } from "node:crypto";
import { SESSION_COOKIE } from "../src/contexts/accounts/sessions.ts";
import type { TestApi } from "./support.ts";

let count = 0;
/** A browser: signed in once, with the keys of its subscription. */
export const createPushBrowser = (api: TestApi, user: number) => {
  const token = api.sessions.start(user);
  const pair = createECDH("prime256v1");
  pair.generateKeys();
  const auth = Buffer.alloc(16, ++count);
  const subscription = {
    endpoint: `https://fcm.googleapis.com/fcm/send/${count}`, expirationTime: null,
    keys: { p256dh: pair.getPublicKey("base64url"), auth: auth.toString("base64url") },
  };
  const call = async (method: string, path: string, body?: unknown) => {
    const response = await fetch(new URL(path, api.server.url), { method, body: body === undefined ? undefined : JSON.stringify(body), headers: { Cookie: `${SESSION_COOKIE}=${token}` } });
    return { status: response.status, body: (await response.json()) as any };
  };
  const read = (body: Buffer) => {
    const [salt, sender, sealed] = [body.subarray(0, 16), body.subarray(21, 86), body.subarray(86)];
    const input = hkdfSync("sha256", pair.computeSecret(sender), auth, Buffer.concat([Buffer.from("WebPush: info\0"), pair.getPublicKey(), sender]), 32);
    const derive = (info: string, length: number) => new Uint8Array(hkdfSync("sha256", new Uint8Array(input), salt, info, length));
    const decipher = createDecipheriv("aes-128-gcm", derive("Content-Encoding: aes128gcm\0", 16), derive("Content-Encoding: nonce\0", 12));
    decipher.setAuthTag(sealed.subarray(-16));
    return JSON.parse(Buffer.concat([decipher.update(sealed.subarray(0, -16)), decipher.final()]).subarray(0, -1).toString());
  };
  return {
    call, subscription, read,
    subscribe: () => call("PUT", "/api/push/subscription", subscription),
    /** What this browser would show. */
    received: () => api.pushes.sent.filter((p) => p.endpoint === subscription.endpoint).map((p) => read(p.body)),
  };
};
