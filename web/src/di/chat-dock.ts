import { ChatDockState } from "../presentation/messages/chat-dock-state.ts";

/** Which chats are open. Apart from messages.ts, because every page has the dock, and few open a chat. */
export const chatDock = new ChatDockState(async (userId) => {
  const { messageStore } = await import("./messages.ts");
  return (await messageStore.findOrStart(userId)).id;
}, () => import("../presentation/messages/parts/chat-windows.ts"));
