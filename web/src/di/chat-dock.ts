import { ChatDockState } from "../presentation/messages/chat-dock-state.ts";

/** Which chats are open. Apart from messages.ts, because every page has the dock, and few open a chat. */
export const chatDock = new ChatDockState(async (userId, text) => {
  const { messageStore } = await import("./messages.ts");
  const { id } = await messageStore.findOrStart(userId);
  if (text) messageStore.thread(id).suggest(text);
  return id;
}, () => import("../presentation/messages/parts/chat-windows.ts"));
