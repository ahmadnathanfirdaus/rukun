/** Profiles live at /{username}, so these addresses of the app itself are never handed out. */
const RESERVED = new Set([
  "en", "id", "friends", "search", "settings", "messages", "notifications", "groups", "events", "marketplace", "posts", "saved",
  "api", "media", "ws",
]);
const MAX_LENGTH = 40;

/** "Budi Santoso" becomes "budi.santoso". Names without any Latin letter or digit fall back to "user". */
export const usernameBase = (name: string): string =>
  name.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, ".").slice(0, MAX_LENGTH).replace(/^\.|\.$/g, "") || "user";

/** The base itself when free, otherwise the first free one of "base.2", "base.3", ... */
export const pickUsername = (base: string, taken: ReadonlySet<string>): string => {
  if (!RESERVED.has(base) && !taken.has(base)) return base;
  let n = 2;
  while (taken.has(`${base}.${n}`)) n++;
  return `${base}.${n}`;
};
