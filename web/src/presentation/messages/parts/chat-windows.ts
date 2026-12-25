import { chatDock } from "../../../di/chat-dock.ts";
import { messageStore } from "../../../di/messages.ts";
import { ChatWindows } from "../chat-windows.ts";

/** A seam like seams.ts. Downloaded with the first chat. */
const Windows = () => ChatWindows({ store: messageStore, dock: chatDock });
export default Windows;
