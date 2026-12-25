import type { ChatMessage } from "./message-log.ts";

/** The voice message that goes on where this one ends: the next message, when the same person recorded it. */
export const nextVoiceKey = (log: readonly ChatMessage[], key: string): string | null => {
  const at = log.findIndex((m) => m.key === key);
  const next = at < 0 ? undefined : log[at + 1];
  return next?.media?.kind === "audio" && next.senderId === log[at].senderId ? next.key : null;
};
