import type { Relationship } from "rukun-contract";

export type FriendAction = "add" | "cancel" | "accept" | "decline" | "unfriend";

/** What the viewer sees right after an action, before the server has answered. */
export const relationshipAfter = (action: FriendAction): Relationship =>
  action === "add" ? "request_sent" : action === "accept" ? "friends" : "none";

/** The backend knows two operations: ask for or accept a friendship, and end whatever there is. */
export const isConnecting = (action: FriendAction): boolean => action === "add" || action === "accept";
