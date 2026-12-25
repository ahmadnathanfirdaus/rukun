import type { Notification } from "rukun-contract";

const DAY = 24 * 60 * 60_000;

/** Splits the list, which is sorted latest first, at the age of one day. */
export const splitByAge = (items: Notification[], now: number): { fresh: Notification[]; earlier: Notification[] } => {
  const at = items.findIndex((n) => now - Date.parse(n.createdAt) >= DAY);
  return at < 0 ? { fresh: items, earlier: [] } : { fresh: items.slice(0, at), earlier: items.slice(at) };
};

/**
 * The server keeps one line per kind and target, so "Ani and 2 others" takes the place of the older line about Budi.
 * The page it leads to tells the target, except for comments: several of them share the page of one post.
 */
export const replaces = (next: Notification, old: Notification): boolean => {
  if (next.id === old.id) return true;
  if (next.kind !== old.kind || next.href !== old.href || next.kind === "comment_reply") return false;
  return next.kind !== "comment_reaction" || next.excerpt === old.excerpt;
};

/** Replies do not say which comment they answer, so only the server knows whether these two are one line. */
export const mayReplace = (next: Notification, old: Notification): boolean =>
  next.id !== old.id && next.kind === "comment_reply" && old.kind === "comment_reply" && next.href === old.href;
