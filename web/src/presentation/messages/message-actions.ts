import { Box, Icon, Modifier, contextMenuItem, key, mutableStateOf, remember, type Content, type ModifierChain } from "compose-typescript";
import { Colors, ContextMenuArea, DropdownMenu, DropdownMenuItem, Text } from "compose-typescript/ui";
import type { ChatMessage } from "../../domain/messages/message-log.ts";
import { stringResource as commonString } from "../../resources/common/strings.ts";
import { stringResource } from "../../resources/messages/strings.ts";
import { RoundButton } from "../shared/buttons.ts";
import { Icons } from "../shared/icons.ts";
import { saveUrl } from "../shared/save-url.ts";
import { messages } from "../shell/locals.ts";
import type { ChatThread } from "./chat-thread.ts";
import { ChatIcons } from "./icons.ts";

interface MessageAction {
  icon: string | string[];
  label: string;
  run: () => void;
}

const rememberActions = (thread: ChatThread, { text, media, state }: ChatMessage): MessageAction[] => {
  const [copied, failed] = [stringResource("message_copied"), commonString("action_failed")];
  const copy = () => navigator.clipboard.writeText(text).then(() => messages.show(copied), () => messages.show(failed));
  return [
    ...(text ? [
      { icon: Icons.copy, label: stringResource("message_copy"), run: () => void copy() },
      { icon: Icons.share, label: stringResource("message_quote"), run: () => thread.quote(text) },
    ] : []),
    ...(media && state === "sent" ? [{ icon: ChatIcons.download, label: stringResource("message_save"), run: () => saveUrl(media.url, media.fileName ?? "") }] : []),
  ];
};

const Items = (thread: ChatThread, message: ChatMessage, close: () => void) => {
  for (const { icon, label, run } of rememberActions(thread, message)) {
    const choose = () => {
      close();
      run();
    };
    key(label, () => DropdownMenuItem({ onClick: choose, leadingIcon: () => Icon(icon) }, () => Text(label)));
  }
};

/** Around the messages: a right click or a long press on one of them opens its menu. */
export const MessageMenuArea = (thread: ChatThread, modifier: ModifierChain, content: Content) => {
  ContextMenuArea<ChatMessage>({
    label: stringResource("message_menu"), onlyItems: true, allowNative: ["fields", "links"], modifier, menu: ({ item, close }) => Items(thread, item, close),
  }, content);
};
/** For the row of a message. */
export const menuOf = (message: ChatMessage): ModifierChain => contextMenuItem(message);

/** Shows the button below it while the pointer is on the row. */
export const revealsActions = Modifier.css({ "--actions": "0" }).hover((m) => m.css({ "--actions": "1" }));

/** The same menu for everybody who does not know about the right click. Always there next to the last message of a group. */
export const MessageMenuButton = ({ thread, message, isLast }: { thread: ChatThread; message: ChatMessage; isLast: boolean }) => {
  const isOpen = remember(() => mutableStateOf(false));
  const close = () => { isOpen.value = false; };
  const label = stringResource("message_menu");
  const isVisible = isOpen.value || isLast;
  Box({ modifier: Modifier.position("relative").css({ "flex-shrink": "0" }) }, () => {
    RoundButton({
      label, icon: Icons.more, size: 28, onClick: () => { isOpen.value = !isOpen.value; },
      modifier: Modifier.background("transparent").color(Colors.muted).css({ opacity: isVisible ? "1" : "var(--actions)" }).focus((m) => m.css({ opacity: "1" }))
        .attr("aria-haspopup", "menu").attr("aria-expanded", String(isOpen.value)),
    });
    // Few of the rows are ever asked for their menu.
    if (isOpen.value) DropdownMenu({ expanded: true, onDismissRequest: close, label, align: "end" }, () => Items(thread, message, close));
  });
};
