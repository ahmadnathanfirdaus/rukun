import { createCipheriv, createECDH, hkdfSync, randomBytes } from "node:crypto";

const CURVE = "prime256v1";
/** One record holds everything; push services refuse more than 4096 bytes anyway. */
const RECORD_BYTES = 4096;
const LAST_RECORD = 2;
/** What is left of a message after the header, the padding mark, and the seal. */
export const MAX_PAYLOAD_BYTES = RECORD_BYTES - 86 - 1 - 16;

/** The keys a browser hands out with its subscription, decoded. */
export interface ReceiverKeys {
  p256dh: Buffer;
  auth: Buffer;
}
/** Made anew for every message. Only the test with the example of the standard passes its own. */
export interface OneTimeSecrets {
  salt: Buffer;
  privateKey: Buffer;
}

const derive = (secret: Uint8Array, salt: Uint8Array, info: Uint8Array | string, bytes: number): Buffer =>
  Buffer.from(hkdfSync("sha256", secret, salt, info, bytes));

/** Encrypts for one browser as in RFC 8291, so the push service in between cannot read it. Throws when the key is not a point on the curve. */
export const encryptPayload = (payload: Uint8Array, { p256dh, auth }: ReceiverKeys, secrets?: OneTimeSecrets): Buffer => {
  if (payload.length > MAX_PAYLOAD_BYTES) throw new Error(`The push message is too large: ${payload.length} bytes`);
  const sender = createECDH(CURVE);
  if (secrets) sender.setPrivateKey(secrets.privateKey);
  else sender.generateKeys();
  const senderKey = sender.getPublicKey();
  const salt = secrets?.salt ?? randomBytes(16);

  const input = derive(sender.computeSecret(p256dh), auth, Buffer.concat([Buffer.from("WebPush: info\0"), p256dh, senderKey]), 32);
  const key = derive(input, salt, "Content-Encoding: aes128gcm\0", 16);
  const nonce = derive(input, salt, "Content-Encoding: nonce\0", 12);

  const cipher = createCipheriv("aes-128-gcm", key, nonce);
  const sealed = Buffer.concat([cipher.update(payload), cipher.update(Buffer.of(LAST_RECORD)), cipher.final(), cipher.getAuthTag()]);
  const header = Buffer.alloc(21);
  salt.copy(header);
  header.writeUInt32BE(RECORD_BYTES, 16);
  header[20] = senderKey.length;
  return Buffer.concat([header, senderKey, sealed]);
};
