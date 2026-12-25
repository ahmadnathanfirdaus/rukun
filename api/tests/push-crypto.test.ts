import { afterAll, describe, expect, test } from "bun:test";
import { createDecipheriv, createECDH, createPublicKey, hkdfSync, verify } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { encryptPayload, MAX_PAYLOAD_BYTES } from "../src/contexts/push/encryption.ts";
import { parseEndpoint } from "../src/contexts/push/endpoints.ts";
import { createVapidSigner, loadVapidKeys } from "../src/contexts/push/vapid.ts";
import { readConfig } from "../src/config.ts";

const raw = (text: string) => Buffer.from(text, "base64url");
const folder = mkdtempSync(join(tmpdir(), "rukun-vapid-"));
afterAll(() => rmSync(folder, { recursive: true, force: true }));

describe("encryption", () => {
  test("gives the result of the example in RFC 8291", () => {
    const body = encryptPayload(
      Buffer.from("When I grow up, I want to be a watermelon"),
      { p256dh: raw("BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4"), auth: raw("BTBZMqHH6r4Tts7J_aSIgg") },
      { salt: raw("DGv6ra1nlYgDCS1FRnbzlw"), privateKey: raw("yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw") },
    );
    expect(body.toString("base64url")).toBe(
      "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_"
      + "yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN",
    );
  });

  test("can be opened by the receiver only, and never repeats itself", () => {
    const receiver = createECDH("prime256v1");
    receiver.generateKeys();
    const keys = { p256dh: receiver.getPublicKey(), auth: Buffer.alloc(16, 7) };
    const open = (body: Buffer, auth = keys.auth): string => {
      const [salt, sender, sealed] = [body.subarray(0, 16), body.subarray(21, 86), body.subarray(86)];
      const input = hkdfSync("sha256", receiver.computeSecret(sender), auth, Buffer.concat([Buffer.from("WebPush: info\0"), keys.p256dh, sender]), 32);
      const derive = (info: string, length: number) => new Uint8Array(hkdfSync("sha256", new Uint8Array(input), salt, info, length));
      const decipher = createDecipheriv("aes-128-gcm", derive("Content-Encoding: aes128gcm\0", 16), derive("Content-Encoding: nonce\0", 12));
      decipher.setAuthTag(sealed.subarray(-16));
      const text = Buffer.concat([decipher.update(sealed.subarray(0, -16)), decipher.final()]);
      expect(text.at(-1)).toBe(2);
      return text.subarray(0, -1).toString();
    };
    const [first, second] = [1, 2].map(() => encryptPayload(Buffer.from("rahasia ☕"), keys));
    expect(open(first)).toBe("rahasia ☕");
    expect(first.subarray(0, 86).equals(second.subarray(0, 86))).toBe(false);
    expect(() => open(first, Buffer.alloc(16))).toThrow();

    expect(encryptPayload(Buffer.alloc(MAX_PAYLOAD_BYTES), keys).length).toBe(4096);
    expect(() => encryptPayload(Buffer.alloc(MAX_PAYLOAD_BYTES + 1), keys)).toThrow();
    expect(() => encryptPayload(Buffer.of(1), { ...keys, p256dh: Buffer.concat([Buffer.of(4), Buffer.alloc(64, 1)]) })).toThrow();
  });
});

describe("the sender's identity", () => {
  /** Reads a header the way a push service does. */
  const check = (header: string) => {
    const [, token, k] = /^vapid t=([\w.-]+), k=([\w-]+)$/.exec(header)!;
    const [head, claims, signature] = token.split(".");
    const point = raw(k);
    const key = createPublicKey({ format: "jwk", key: { kty: "EC", crv: "P-256", x: point.subarray(1, 33).toString("base64url"), y: point.subarray(33).toString("base64url") } });
    return {
      isValid: verify("sha256", Buffer.from(`${head}.${claims}`), { key, dsaEncoding: "ieee-p1363" }, raw(signature)),
      head: raw(head).toString(), claims: JSON.parse(raw(claims).toString()),
    };
  };

  test("this check accepts the example in RFC 8292", () => {
    const example = check(
      "vapid t=eyJ0eXAiOiJKV1QiLCJhbGciOiJFUzI1NiJ9.eyJhdWQiOiJodHRwczovL3B1c2guZXhhbXBsZS5uZXQiLCJleHAiOjE0NTM1MjM3NjgsInN1YiI6Im1haWx0bzpwdXNoQGV4YW1wbGUuY29tIn0"
      + ".i3CYb7t4xfxCDquptFOepC9GAu_HLGkMlMuCGSK2rpiUfnK9ojFwDXb1JrErtmysazNjjvW2L9OkSSHzvoD1oA, "
      + "k=BA1Hxzyi1RUM1b5wjxsn7nGxAszw2u61m164i3MrAIxHF6YK5h4SDYic-dRuU_RCPCfA5aq9ojSwk5Y2EmClBPs",
    );
    expect(example).toMatchObject({ isValid: true, claims: { aud: "https://push.example.net" } });
  });

  test("and the header made here, for one service and at most a day", () => {
    const keys = loadVapidKeys({ keys: null, keyFile: join(folder, "a/vapid.json") });
    const { isValid, head, claims } = check(createVapidSigner(keys, "mailto:a@b.test", () => 1_000_000)("https://fcm.googleapis.com/fcm/send/abc"));
    expect(isValid).toBe(true);
    expect(head).toBe('{"typ":"JWT","alg":"ES256"}');
    expect(claims).toEqual({ aud: "https://fcm.googleapis.com", exp: 1000 + 12 * 3600, sub: "mailto:a@b.test" });
  });

  test("the keys are made once and only their owner can read them", () => {
    const keyFile = join(folder, "b.json");
    const keys = loadVapidKeys({ keys: null, keyFile });
    expect(raw(keys.publicKey).length).toBe(65);
    expect(loadVapidKeys({ keys: null, keyFile })).toEqual(keys);
    expect(statSync(keyFile).mode & 0o777).toBe(0o600);
    // Keys from the environment win and leave the disk alone.
    expect(loadVapidKeys({ keys, keyFile: join(folder, "c.json") })).toEqual(keys);
    expect(existsSync(join(folder, "c.json"))).toBe(false);
  });

  test("damaged keys are reported, not replaced", () => {
    const keyFile = join(folder, "d.json");
    const other = loadVapidKeys({ keys: null, keyFile: join(folder, "e.json") });
    const keys = loadVapidKeys({ keys: null, keyFile });
    for (const content of ["", "{}", "null", JSON.stringify({ ...keys, publicKey: other.publicKey })]) {
      writeFileSync(keyFile, content);
      expect(() => loadVapidKeys({ keys: null, keyFile })).toThrow("VAPID");
      expect(readFileSync(keyFile, "utf8")).toBe(content);
    }
    expect(() => readConfig({ RUKUN_VAPID_PUBLIC_KEY: keys.publicKey })).toThrow();
    expect(() => readConfig({ RUKUN_VAPID_SUBJECT: "admin" })).toThrow();
  });
});

test("only known push services are contacted", () => {
  const { hosts } = readConfig({}).push;
  for (const address of [
    "https://fcm.googleapis.com/fcm/send/abc:def", "https://updates.push.services.mozilla.com/wpush/v2/x", "https://web.push.apple.com/Q", "https://wns2-sg2p.notify.windows.com/w/?token=a",
  ]) expect(parseEndpoint(address, hosts)).toBe(address);
  for (const address of [
    "http://fcm.googleapis.com/x", "https://localhost/x", "https://127.0.0.1/x", "https://[::1]/x", "https://169.254.169.254/latest/meta-data", "https://192.168.1.1/",
    "https://fcm.googleapis.com:8443/x", "https://fcm.googleapis.com@127.0.0.1/x", "https://a:b@fcm.googleapis.com/x", "https://fcm.googleapis.com.jahat.test/x",
    "https://jahatpush.apple.com/x", "https://push.apple.com/x", "https://.push.apple.com/x", "https://fcm.googleapis.com./x", "https://jahat.test/?fcm.googleapis.com",
    "https://jahat.test/#.push.apple.com", "https://jahat.test\\.push.apple.com/", "file:///etc/passwd", "//fcm.googleapis.com/x", "", null, 5, `https://fcm.googleapis.com/${"a".repeat(2000)}`,
  ]) expect([address, parseEndpoint(address, hosts)]).toEqual([address, null]);
  expect(readConfig({ RUKUN_PUSH_HOSTS: " Push.Example.test, " }).push.hosts).toEqual(["push.example.test"]);
});
