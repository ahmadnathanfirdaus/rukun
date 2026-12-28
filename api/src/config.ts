import { dirname, join } from "node:path";
import type { MediaKind } from "rukun-contract";

const MB = 1024 * 1024;

/** Which kinds are welcome for which purpose is decided in contexts/media/uploads/purposes.ts. */
export interface UploadLimits {
  /** Largest file of each kind. */
  maxBytes: Record<MediaKind, number>;
  /** Largest part of a resumable upload. */
  chunkBytes: number;
  /** Unfinished uploads one person may have, and their announced size together. */
  openSessions: number;
  openBytes: number;
  /** Everything one person has stored, used or not. */
  storageBytes: number;
}
export interface PushConfig {
  /** Where the key pair is kept when it does not come from the environment. Created on first use. */
  keyFile: string;
  /** base64url, as printed by the usual VAPID tools. */
  keys: { publicKey: string; privateKey: string } | null;
  /** How a push service can reach whoever runs this server: a mailto: or https: address. */
  subject: string;
  /** Push services the server may talk to. "*.example.com" covers every host below example.com. */
  hosts: string[];
}
export interface Config {
  port: number;
  databasePath: string;
  /** Folder for uploaded files. */
  uploadsPath: string;
  uploads: UploadLimits;
  push: PushConfig;
  /** Lets visitors enter as the demo user without a password. Off in production unless asked for. */
  demoLogin: boolean;
  /** Read visitor addresses from X-Forwarded-For. Only safe when every request passes through your own proxy. */
  trustProxy: boolean;
  /** Fills an empty database with dummy people. Never in production: the demo password is in the repository. */
  seedWhenEmpty: boolean;
  /** What the address bar shows, such as "https://rukun.example". Without it, the browser says it. */
  origin: string | null;
  /** Marks the session cookie as HTTPS-only. */
  secureCookies: boolean;
}

type Environment = Record<string, string | undefined>;

/** Chrome and Edge on Android, Firefox, Safari, and Edge on Windows. */
const PUSH_HOSTS = ["fcm.googleapis.com", "*.push.services.mozilla.com", "*.push.apple.com", "*.notify.windows.com"];

const readUploadLimits = (env: Environment): UploadLimits => {
  const read = (name: string, fallback: number): number => {
    const value = Number(env[name] || fallback);
    if (!Number.isFinite(value) || value <= 0) throw new Error(`${name} has to be a number above zero: ${env[name]}`);
    return value;
  };
  const megabytes = (name: string, fallback: number): number => Math.floor(read(name, fallback) * MB);
  return {
    maxBytes: {
      image: megabytes("RUKUN_MAX_IMAGE_MB", 10),
      video: megabytes("RUKUN_MAX_VIDEO_MB", 200),
      audio: megabytes("RUKUN_MAX_AUDIO_MB", 25),
      file: megabytes("RUKUN_MAX_FILE_MB", 25),
    },
    chunkBytes: megabytes("RUKUN_UPLOAD_CHUNK_MB", 4),
    openSessions: Math.ceil(read("RUKUN_OPEN_UPLOADS", 20)),
    openBytes: megabytes("RUKUN_OPEN_UPLOADS_MB", 600),
    storageBytes: megabytes("RUKUN_USER_STORAGE_MB", 5 * 1024),
  };
};

const readPush = (env: Environment, dataFolder: string): PushConfig => {
  const { RUKUN_VAPID_PUBLIC_KEY: publicKey, RUKUN_VAPID_PRIVATE_KEY: privateKey } = env;
  if (Boolean(publicKey) !== Boolean(privateKey)) throw new Error("RUKUN_VAPID_PUBLIC_KEY and RUKUN_VAPID_PRIVATE_KEY have to be set together");
  const subject = env.RUKUN_VAPID_SUBJECT || "mailto:admin@example.com";
  if (!/^(mailto:|https:\/\/)\S+$/.test(subject)) throw new Error(`RUKUN_VAPID_SUBJECT has to be a mailto: or https: address: ${subject}`);
  return {
    keyFile: env.RUKUN_VAPID_FILE || join(dataFolder, "vapid.json"),
    keys: publicKey && privateKey ? { publicKey, privateKey } : null,
    subject,
    hosts: env.RUKUN_PUSH_HOSTS?.split(",").map((h) => h.trim().toLowerCase()).filter(Boolean) ?? PUSH_HOSTS,
  };
};

export const readConfig = (env: Environment = process.env): Config => {
  const port = Number(env.RUKUN_PORT ?? 8788);
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error(`RUKUN_PORT is not valid: ${env.RUKUN_PORT}`);
  const production = env.NODE_ENV === "production";
  const data = join(import.meta.dir, "../data");
  const databasePath = env.RUKUN_DATABASE ?? join(data, "rukun.db");
  return {
    port,
    databasePath,
    uploadsPath: env.RUKUN_UPLOADS ?? join(data, "uploads"),
    uploads: readUploadLimits(env),
    push: readPush(env, databasePath === ":memory:" ? data : dirname(databasePath)),
    demoLogin: env.RUKUN_DEMO_LOGIN ? env.RUKUN_DEMO_LOGIN === "1" : !production,
    trustProxy: env.RUKUN_TRUST_PROXY === "1",
    seedWhenEmpty: !production,
    origin: env.RUKUN_ORIGIN ? new URL(env.RUKUN_ORIGIN).origin : null,
    secureCookies: production,
  };
};
