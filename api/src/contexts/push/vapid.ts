import { createECDH, createPrivateKey, sign, type KeyObject } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import type { PushConfig } from "../../config.ts";

/** Push services accept at most 24 hours. */
const TOKEN_SECONDS = 12 * 60 * 60;

export interface VapidKeys {
  /** The uncompressed point, 65 bytes in base64url. Browsers subscribe with it. */
  publicKey: string;
  privateKey: string;
}

const encode = (value: object): string => Buffer.from(JSON.stringify(value)).toString("base64url");

const createKeys = (): VapidKeys => {
  const pair = createECDH("prime256v1");
  pair.generateKeys();
  // The private key may come out shorter when it starts with zeros.
  const privateKey = Buffer.concat([Buffer.alloc(32), pair.getPrivateKey()]).subarray(-32);
  return { publicKey: pair.getPublicKey("base64url"), privateKey: privateKey.toString("base64url") };
};

const checkKeys = (keys: VapidKeys, source: string): VapidKeys => {
  try {
    const pair = createECDH("prime256v1");
    pair.setPrivateKey(Buffer.from(keys.privateKey, "base64url"));
    if (pair.getPublicKey("base64url") === keys.publicKey) return keys;
  } catch {
    // Answered below, without printing the key.
  }
  throw new Error(`The VAPID keys in ${source} are broken or do not belong together`);
};

/**
 * Reads the key pair, or makes one the first time. It has to stay the same: every subscription is tied to it.
 * That is also why a damaged file is an error and not replaced.
 */
export const loadVapidKeys = ({ keys, keyFile }: Pick<PushConfig, "keys" | "keyFile">): VapidKeys => {
  if (keys) return checkKeys(keys, "environment");
  try {
    mkdirSync(dirname(keyFile), { recursive: true });
    const created = createKeys();
    // "wx" fails when the file exists, so two servers starting together end up with the same keys.
    writeFileSync(keyFile, `${JSON.stringify(created, null, 2)}\n`, { flag: "wx", mode: 0o600 });
    return created;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
  }
  let stored: VapidKeys;
  try {
    stored = JSON.parse(readFileSync(keyFile, "utf8"));
  } catch {
    throw new Error(`Could not read the VAPID key file: ${keyFile}`);
  }
  return checkKeys({ publicKey: String(stored?.publicKey), privateKey: String(stored?.privateKey) }, keyFile);
};

/** Turns raw keys into something `sign` accepts. */
export const toSigningKey = ({ publicKey, privateKey }: VapidKeys): KeyObject => {
  const point = Buffer.from(publicKey, "base64url");
  const [x, y] = [point.subarray(1, 33), point.subarray(33)].map((part) => part.toString("base64url"));
  return createPrivateKey({ format: "jwk", key: { kty: "EC", crv: "P-256", x, y, d: privateKey } });
};

/** The Authorization header of RFC 8292: tells the push service who is sending, for this service only and for half a day. */
export const createVapidSigner = (keys: VapidKeys, subject: string, now: () => number) => {
  const key = toSigningKey(keys);
  return (endpoint: string): string => {
    const claims = { aud: new URL(endpoint).origin, exp: Math.floor(now() / 1000) + TOKEN_SECONDS, sub: subject };
    const content = `${encode({ typ: "JWT", alg: "ES256" })}.${encode(claims)}`;
    const signature = sign("sha256", Buffer.from(content), { key, dsaEncoding: "ieee-p1363" }).toString("base64url");
    return `vapid t=${content}.${signature}, k=${keys.publicKey}`;
  };
};
