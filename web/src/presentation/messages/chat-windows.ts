import { Modifier, key } from "compose-typescript";
import { KeepInSync } from "../notifications/live-store.ts";
import type { ChatDockState } from "./chat-dock-state.ts";
import { ChatWindow } from "./chat-window.ts";
import { DockRow } from "./dock-frame.ts";
import type { MessageStore } from "./message-store.ts";

/** Chat windows along the bottom edge. */
export const ChatWindows = ({ store, dock }: { store: MessageStore; dock: ChatDockState }) => {
  const chats = dock.chats.value;
  KeepInSync(store);
  DockRow(() => {
    chats.forEach((chat, i) => key(chat.conversationId, () => ChatWindow({ store, dock, chat, modifier: i < 2 ? Modifier : onlyWide })));
  });
};

/** Three windows do not fit on a tablet, so the oldest one waits there. */
const onlyWide = Modifier.css({ display: "none" }).lg((m) => m.css({ display: "flex" }));
