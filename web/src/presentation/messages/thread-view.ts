import { Alignment, Box, DisposableEffect, Element, Modifier, rememberElementRef } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import { FileDropZone } from "compose-typescript/ui/files";
import { ATTACHMENT_ACCEPT } from "../../domain/messages/attachment-rules.ts";
import { stringResource } from "../../resources/messages/strings.ts";
import { EmptyState, ErrorNotice, RowSkeletons } from "../shared/states.ts";
import { Type } from "../theme/theme.ts";
import type { ChatThread } from "./chat-thread.ts";
import { Composer } from "./composer.ts";
import { MessageLog } from "./message-log-view.ts";
import type { MessageStore } from "./message-store.ts";

const column = Modifier.fillMaxWidth().css({ display: "flex", "flex-direction": "column", flex: "1 1 0", "min-height": "0" });

export interface ThreadViewProps {
  store: MessageStore;
  conversationId: number;
  focusRequest: number;
}
/** Messages and text field of one conversation, without a header. Fills the height that is left. */
export const ThreadView = ({ store, conversationId, focusRequest }: ThreadViewProps) => {
  const thread = store.thread(conversationId);
  const conversation = store.conversation(conversationId);
  const { status } = thread;
  const ref = rememberElementRef();

  // Windows that do not fit on a narrow screen are hidden, but stay open.
  const isSeen = () => ref.current?.checkVisibility?.() ?? true;
  DisposableEffect(thread, () => thread.open(isSeen));
  Element("div", { ref, modifier: column }, () => {
    if (status === "missing") return EmptyState({ title: stringResource("missing_title"), body: stringResource("missing_body"), icon: "chat" });
    if (status === "error") return ErrorNotice(() => thread.pager.retry());
    if (status !== "ready" || !conversation) return Element("div", { modifier: Modifier.fillMaxWidth().padding(16) }, () => RowSkeletons(4));
    DropArea(thread, () => {
      MessageLog({
        thread, conversation,
        onSeen: (isReturning) => {
          if (!isSeen()) return;
          if (isReturning) thread.markUnread(conversation.unreadCount);
          store.markRead(conversationId);
        },
      });
      Composer({ thread, focusRequest });
    });
  });
};

/** Files can be dropped anywhere on the conversation. */
const DropArea = (thread: ChatThread, content: () => void) => {
  FileDropZone({
    label: stringResource("drop_here"), accept: ATTACHMENT_ACCEPT, multiple: true, onPick: (picked) => thread.attachments.add(picked),
    modifier: column.position("relative"),
  }, (zone) => {
    content();
    if (zone.dropState !== "idle") DropTarget();
  });
};
/** Only a picture: the drop itself lands on what is below. */
const DropTarget = () => {
  Box({
    contentAlignment: Alignment.Center,
    modifier: Modifier.position("absolute", { top: 8, right: 8, bottom: 8, left: 8 }).zIndex(5).css({ "pointer-events": "none" })
      .border(2, Colors.primary, "dashed").borderRadius(12).background(`color-mix(in oklab, ${Colors.surface} 88%, transparent)`),
  }, () => Text(stringResource("drop_here"), { style: Type.title }));
};
