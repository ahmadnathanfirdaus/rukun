import type { ChatMessage } from "../../domain/messages/message-log.ts";
import type { Message } from "rukun-contract";
import { getString } from "../../resources/messages/strings.ts";

/** The words of a message, or what was sent instead. */
export const messageText = (locale: string, { text, media }: Pick<Message | ChatMessage, "text" | "media">): string => {
  if (text) return text;
  switch (media?.kind) {
    case "video": return getString(locale, "preview_video");
    case "audio": return getString(locale, "preview_voice");
    case "file": return media.fileName ? getString(locale, "preview_named_file", media.fileName) : getString(locale, "preview_file");
    default: return getString(locale, "preview_photo");
  }
};
