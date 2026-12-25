import { DisposableEffect, LocalRouter, rememberLocale, type Content } from "compose-typescript";
import { getString } from "../../resources/common/strings.ts";
import { messages } from "../shell/locals.ts";
import type { ChatDockState } from "./chat-dock-state.ts";

/** Below this width a chat opens as a page. Matches Modifier.md. */
const PHONE = "(max-width: 767.98px)";

/** Carries out openChatWith(), because only here the router is known, and shows the windows while there are any. */
export const ChatArea = (dock: ChatDockState, windows: Content) => {
  const router = LocalRouter.current;
  const locale = rememberLocale();
  const isMessagesPage = /^\/messages(\/|$)/.test(router.match.path);
  const request = dock.request.value;

  DisposableEffect(request, () => {
    if (!request) return;
    dock.requestHandled();
    if (request.type === "failed") messages.show(getString(locale, "action_failed"));
    else if (isMessagesPage || matchMedia(PHONE).matches) router.navigate(router.href(`/messages/${request.conversationId}`));
    else dock.show(request.conversationId);
  });
  if (!isMessagesPage && dock.chats.value.length) windows();
};
