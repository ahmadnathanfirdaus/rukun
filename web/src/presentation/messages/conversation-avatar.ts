import { Alignment, Box, Icon, Modifier } from "compose-typescript";
import { Colors } from "compose-typescript/ui";
import type { Conversation } from "rukun-contract";
import { Avatar } from "../shared/avatar.ts";
import { Icons } from "../shared/icons.ts";

/** The other person with their online state, or two members of a group. */
export const ConversationAvatar = (conversation: Conversation, size: number) => {
  const [first, second] = conversation.others;
  if (first && second) {
    const part = Math.round(size * 0.68);
    Box({ modifier: Modifier.position("relative").size(size).css({ "flex-shrink": "0" }) }, () => {
      Avatar(second, { size: part, modifier: Modifier.position("absolute", { top: 0, right: 0 }) });
      Avatar(first, { size: part, modifier: Modifier.position("absolute", { bottom: 0, left: 0 }).css({ outline: `2px solid ${Colors.surface}` }).borderRadius("50%") });
    });
  } else if (first) {
    Avatar(first, { size, showOnline: true });
  } else {
    Box({ contentAlignment: Alignment.Center, modifier: Modifier.size(size).borderRadius("50%").background(Colors.surfaceVariant).css({ "flex-shrink": "0" }) },
      () => Icon(Icons.groups, { size: Math.round(size / 2) }));
  }
};
