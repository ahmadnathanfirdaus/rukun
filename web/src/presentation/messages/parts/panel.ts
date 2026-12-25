import type { MutableState } from "compose-typescript";
import { alerts } from "../../../di/alerts.ts";
import { chatDock } from "../../../di/chat-dock.ts";
import { messageStore } from "../../../di/messages.ts";
import { MessagesPanel } from "../messages-panel.ts";

/** A seam like seams.ts. Downloaded when someone is about to open the menu. */
const Panel = ({ popup }: { popup: MutableState<boolean> }) => MessagesPanel({ store: messageStore, dock: chatDock, alerts, popup });
export default Panel;
