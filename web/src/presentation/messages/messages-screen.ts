import { Alignment, Arrangement, Column, DisposableEffect, Element, Icon, Link, Modifier, Row, key, rememberElementRef } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import { stringResource } from "../../resources/messages/strings.ts";
import { KeepInSync } from "../notifications/live-store.ts";
import { Icons } from "../shared/icons.ts";
import { EmptyState } from "../shared/states.ts";
import { HEADER_HEIGHT, Type } from "../theme/theme.ts";
import { ConversationList } from "./conversation-list.ts";
import { ConversationTitle } from "./conversation-title.ts";
import { KEYBOARD_INSET, followKeyboard } from "./keyboard-inset.ts";
import type { MessageStore } from "./message-store.ts";
import { ThreadView } from "./thread-view.ts";
import { TitleOf } from "../shared/page-title.ts";
import { hiddenLook } from "../shared/hidden-text.ts";

/** Height of the tab bar on phones and tablets, including the gap the shell leaves for it. */
const TAB_BAR = 60;

/** List and conversation next to each other; on phones the address decides which one is shown. */
export const MessagesScreen = ({ store, conversationId }: { store: MessageStore; conversationId: number | null }) => {
  const isOpen = conversationId !== null;
  KeepInSync(store);
  // On phones the list, with its title, makes room for an open conversation.
  if (isOpen) Text(stringResource("title"), { as: "h1", modifier: hiddenLook.md((m) => m.css({ display: "none" })) });
  TitleOf(conversationId === null ? undefined : store.conversation(conversationId)?.title);
  Element("div", {
    // The on-screen keyboard covers the tab bar first, and only then the text field.
    modifier: followKeyboard.fillMaxWidth().css({ display: "flex", height: `calc(100dvh - ${HEADER_HEIGHT}px - max(${TAB_BAR}px, ${KEYBOARD_INSET}))`, overflow: "hidden" })
      .lg((m) => m.css({ height: `calc(100dvh - ${HEADER_HEIGHT}px - ${KEYBOARD_INSET})` })).background(Colors.surface),
  }, () => {
    ListPane(store, conversationId);
    Element("div", {
      modifier: Modifier.weight(1).fillMaxHeight().css({ display: isOpen ? "flex" : "none", "flex-direction": "column" }).md((m) => m.css({ display: "flex" })),
    }, () => {
      if (isOpen) ConversationPane(store, conversationId);
      else EmptyState({ title: stringResource("pick_title"), body: stringResource("pick_body"), icon: "chat" });
    });
  });
};

const ListPane = (store: MessageStore, conversationId: number | null) => {
  const ref = rememberElementRef();
  Element("section", {
    ref,
    modifier: Modifier.fillMaxWidth().fillMaxHeight().verticalScroll().padding(8)
      .css({ display: conversationId === null ? "block" : "none", "flex-shrink": "0", "border-right": `1px solid ${Colors.outline}`, "scrollbar-width": "thin" })
      .md((m) => m.width(320).css({ display: "block" })).lg((m) => m.width(360)),
    attrs: { "aria-label": stringResource("title") },
    on: { scroll: (e) => { store.listScroll = e.currentTarget.scrollTop; } },
  }, () => {
    Element("div", { modifier: Modifier.padding(8) }, () => Text(stringResource("title"), { as: "h1", style: Type.page }));
    ConversationList({ store, selectedId: conversationId ?? undefined });
  });
  // Every conversation is its own page, so the list is new each time and has to return to its place.
  DisposableEffect(true, () => { ref.current!.scrollTop = store.listScroll; });
};

const ConversationPane = (store: MessageStore, id: number) => {
  Row({
    modifier: Modifier.fillMaxWidth().height(60).padding({ horizontal: 12 }).css({ "border-bottom": `1px solid ${Colors.outline}`, "flex-shrink": "0" }),
    verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(8),
  }, () => {
    Link({
      href: "/messages", contentDescription: stringResource("back"),
      modifier: Modifier.size(40).borderRadius("50%").color(Colors.onSurface).css({ display: "grid", "place-items": "center", "flex-shrink": "0" }).md((m) => m.css({ display: "none" })),
    }, () => Icon(Icons.back));
    if (store.thread(id).status === "missing") Column({ modifier: Modifier.weight(1) }, () => Text(stringResource("missing_title"), { as: "h2", style: Type.strong }));
    else ConversationTitle(store.conversation(id), 40);
  });
  // Another conversation starts from nothing: a recording or a voice message never goes on in the wrong place.
  key(id, () => ThreadView({ store, conversationId: id, focusRequest: 0 }));
};
