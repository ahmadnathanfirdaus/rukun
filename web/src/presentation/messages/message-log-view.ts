import {
  Alignment, Arrangement, Box, Column, DisposableEffect, LazyColumn, Modifier, Row, derivedStateOf, mutableStateOf, remember, rememberDelayedVisible,
  rememberLazyListState, type LazyListState,
} from "compose-typescript";
import { CircularProgressIndicator, Colors, Text } from "compose-typescript/ui";
import type { Conversation } from "rukun-contract";
import { toLogItems, type LogItem } from "../../domain/messages/log-items.ts";
import { buildRows } from "../../domain/messages/thread-rows.ts";
import { stringResource } from "../../resources/messages/strings.ts";
import { stringResource as commonString } from "../../resources/common/strings.ts";
import { ActionButton } from "../shared/buttons.ts";
import { Avatar } from "../shared/avatar.ts";
import { rememberMe } from "../shell/locals.ts";
import { Type } from "../theme/theme.ts";
import type { ChatThread } from "./chat-thread.ts";
import { DateLine, SenderLine, UnreadLine } from "./log-lines.ts";
import { OpenedMedia } from "./media/opened-media.ts";
import { MessageMenuArea } from "./message-actions.ts";
import { MessageRow } from "./message-bubble.ts";
import { NewMessageAnnouncer } from "./new-message-announcer.ts";
import { ToNewestButton } from "./to-newest-button.ts";
import { VoiceQueue } from "./voice/voice-queue.ts";

/** Closer to the end than this counts as being there. The list then follows new messages. */
const NEAR_NEWEST = 48;
/** Older messages are fetched while the reader still has this many lines to go. */
const PREFETCH_LINES = 12;

const isAtNewest = (list: LazyListState) => list.firstVisibleItemIndex === 0 && list.firstVisibleItemScrollOffset <= NEAR_NEWEST;

export interface MessageLogProps {
  thread: ChatThread;
  conversation: Conversation;
  /** Someone sees the latest messages. `isReturning` when they were not looking at the end of the list before. */
  onSeen: (isReturning: boolean) => void;
}
/** Scrolling part of a conversation. Only the lines near the screen are on the page. */
export const MessageLog = ({ thread, conversation, onSeen }: MessageLogProps) => {
  const me = rememberMe();
  const list = rememberLazyListState();
  const voices = remember(thread, () => new VoiceQueue(() => thread.log.value));
  const opened = remember(thread, () => mutableStateOf<string | null>(null));
  const open = remember(opened, () => (messageKey: string) => { opened.value = messageKey; });
  const log = thread.log.value;
  const typing = thread.typing.value;
  const unreadFrom = thread.unreadFrom.value;
  const { isGroup, others, unreadCount } = conversation;
  const nameOf = (id: number) => (id === me.id ? me.name : others.find((p) => p.id === id)?.name ?? "");
  /** Newest first, as the list counts. */
  const lines = remember(log, me.id, isGroup, unreadFrom, () => toLogItems(buildRows(log, me.id), { isGroup, unreadFrom }).reverse());
  const isAtEnd = remember(list, () => derivedStateOf(() => isAtNewest(list))).value;

  Box({ modifier: Modifier.fillMaxWidth().position("relative").css({ display: "flex", "flex-direction": "column", flex: "1 1 0", "min-height": "0" }) }, () => {
    MessageMenuArea(thread, Modifier.fillMaxWidth().css({ display: "flex", "flex-direction": "column", flex: "1 1 0", "min-height": "0" }), () => LazyColumn({
      state: list, scroll: "self", reverseLayout: true, contentPadding: 12,
      // Lines come and go while scrolling, so only NewMessageAnnouncer speaks.
      modifier: Modifier.css({ flex: "1 1 0", "min-height": "0", "scrollbar-width": "thin" })
        .semantics({ role: "log", label: stringResource("with", conversation.title) }).attr("aria-live", "off"),
    }, ({ item, items }) => {
      for (const id of typing) {
        const person = others.find((p) => p.id === id);
        if (person) item({ key: `typing:${id}` }, () => TypingBubble(person.name, person.avatarUrl));
      }
      items(lines, { key: (line) => line.key }, (line) => LogLine({ line, thread, conversation, voices, onOpen: open }));
      if (!log.length) item({ key: "first" }, FirstMessage);
      // A new key with every page. Otherwise the list would hold on to this line, and jump up with it.
      if (thread.pager.hasMore) item({ key: `older:${thread.pager.items.length}` }, () => OlderMessages(thread));
    }));
    if (!isAtEnd) ToNewestButton({ unread: unreadCount, onClick: () => void list.animateScrollToItem(0) });
  });
  OpenedMedia({ thread, opened, nameOf });
  NewMessageAnnouncer({ thread, conversation });

  LoadOlder({ thread, list });
  const newest = log.at(-1);
  const ownKey = newest?.state === "sending" ? newest.key : null;
  DisposableEffect(ownKey, () => {
    if (ownKey) list.scrollToItem(0);
  });
  SeenReport({ unreadCount, isAtEnd, onSeen });
};

/** Messages count as read once they are really in front of someone, not above the end, in a background tab, or in a hidden window. */
const SeenReport = ({ unreadCount, isAtEnd, onSeen }: { unreadCount: number; isAtEnd: boolean; onSeen: (isReturning: boolean) => void }) => {
  const last = remember(() => ({ wasSeen: false }));
  DisposableEffect(isAtEnd, unreadCount, () => {
    const isReturning = !last.wasSeen;
    last.wasSeen = isAtEnd;
    if (!isAtEnd || !unreadCount) return;
    if (document.visibilityState !== "hidden") onSeen(isReturning);
    const shown = () => { if (document.visibilityState !== "hidden") onSeen(true); };
    document.addEventListener("visibilitychange", shown);
    return () => document.removeEventListener("visibilitychange", shown);
  });
};

const LoadOlder = ({ thread: { pager }, list }: { thread: ChatThread; list: LazyListState }) => {
  const isNear = remember(list, () => derivedStateOf(() => {
    const { visibleItemsInfo, totalItemsCount } = list.layoutInfo;
    const oldest = visibleItemsInfo.at(-1);
    return oldest !== undefined && oldest.index >= totalItemsCount - PREFETCH_LINES;
  })).value;
  const isIdle = pager.hasMore && pager.appendState.status === "idle" && pager.refreshState.status !== "loading";
  // Looks again after every page, also when the messages do not fill the screen yet.
  DisposableEffect(isNear && isIdle, pager.items.length, () => {
    if (isNear && isIdle) pager.loadMore();
  });
};

interface LogLineProps {
  line: LogItem;
  thread: ChatThread;
  conversation: Conversation;
  voices: VoiceQueue;
  onOpen: (key: string) => void;
}
const LogLine = ({ line, thread, conversation: { others, isGroup }, voices, onOpen }: LogLineProps) => {
  const nameOf = (id: number) => others.find((p) => p.id === id)?.name ?? "";
  switch (line.type) {
    case "section": return DateLine(line.at, line.withDay);
    case "unread": return UnreadLine();
    case "sender": return SenderLine(nameOf(line.senderId));
    case "message": {
      const { message } = line.row;
      const avatar = others.find((p) => p.id === message.senderId)?.avatarUrl ?? "";
      return MessageRow({ ...line.row, thread, voices, onOpen, isGroup, senderName: nameOf(message.senderId), senderAvatar: avatar });
    }
  }
};

const FirstMessage = () => {
  Text(stringResource("first_message"), { as: "p", style: Type.small, color: Colors.muted, textAlign: "center", modifier: Modifier.fillMaxWidth().padding(24) });
};

/** Always equally high while there is more, so loading does not move the messages. */
const OlderMessages = (thread: ChatThread) => {
  const { pager } = thread;
  const { status } = pager.appendState;
  const isLoading = rememberDelayedVisible(status === "loading").value;
  Row({
    modifier: Modifier.fillMaxWidth().height(48), verticalAlignment: Alignment.CenterVertically,
    horizontalArrangement: Arrangement.spacedBy(8, Arrangement.Center),
  }, () => {
    if (isLoading) CircularProgressIndicator({ label: stringResource("older_loading") });
    if (status !== "error") return;
    Text(stringResource("older_failed"), { style: Type.small, color: Colors.muted });
    ActionButton({ label: commonString("retry"), onClick: () => pager.retry() });
  });
};

const TypingBubble = (name: string, avatarUrl: string) => {
  Row({ modifier: Modifier.fillMaxWidth(), verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(8) }, () => {
    Avatar({ name, avatarUrl, isOnline: false }, { size: 28 });
    Column({ modifier: Modifier.background(Colors.surfaceVariant).borderRadius(18).padding({ horizontal: 12, vertical: 8 }).attr("data-k-motion", "pulse") },
      () => Text(`${stringResource("typing", name)}…`, { style: Type.small, color: Colors.muted }));
  });
};
