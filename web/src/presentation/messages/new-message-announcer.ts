import { DisposableEffect, Element, mutableStateOf, remember, rememberLocale } from "compose-typescript";
import type { Conversation } from "rukun-contract";
import type { ChatMessage } from "../../domain/messages/message-log.ts";
import { getString } from "../../resources/messages/strings.ts";
import { hiddenLook } from "../shared/hidden-text.ts";
import { rememberMe } from "../shell/locals.ts";
import type { ChatThread } from "./chat-thread.ts";
import { messageText } from "./message-text.ts";

/** Afterwards the words are gone, so nobody comes across them again while reading the page. */
const CLEAR_AFTER_MS = 5000;
/** More at once would take longer to hear than to read. */
const MOST = 3;

const newestIdOf = (log: readonly ChatMessage[]) => log.reduce((max, m) => Math.max(max, m.id ?? 0), 0);

/** Reads new messages aloud, and says when an own one was not sent. Older ones that are loaded or scrolled to stay quiet. */
export const NewMessageAnnouncer = ({ thread, conversation }: { thread: ChatThread; conversation: Conversation }) => {
  const me = rememberMe();
  const locale = rememberLocale();
  const spoken = remember(() => mutableStateOf(""));
  const log = thread.log.value;
  const heard = remember(thread, () => ({ until: newestIdOf(log), failed: 0 }));

  // Always there, because screen readers only notice changes in something they already know.
  Element("div", { modifier: hiddenLook, attrs: { role: "status", "aria-live": "polite" }, text: spoken.value });
  DisposableEffect(log, () => {
    const fresh = log.filter((m) => m.id !== null && m.id > heard.until && m.senderId !== me.id).slice(-MOST);
    const failed = log.filter((m) => m.state === "failed").length;
    const nameOf = (id: number) => conversation.others.find((p) => p.id === id)?.name ?? "";
    const words = [
      ...fresh.map((m) => `${nameOf(m.senderId)}: ${messageText(locale, m)}`),
      ...(failed > heard.failed ? [getString(locale, "receipt_failed")] : []),
    ];
    heard.until = Math.max(heard.until, newestIdOf(log));
    heard.failed = failed;
    if (words.length) spoken.value = words.join(". ");
  });
  const text = spoken.value;
  DisposableEffect(text, () => {
    if (!text) return;
    const timer = setTimeout(() => { spoken.value = ""; }, CLEAR_AFTER_MS);
    return () => clearTimeout(timer);
  });
};
