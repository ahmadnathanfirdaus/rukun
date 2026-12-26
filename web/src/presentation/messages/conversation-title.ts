import { Alignment, Arrangement, Column, Modifier, Row } from "compose-typescript";
import { Colors, Skeleton, Text } from "compose-typescript/ui";
import type { Conversation } from "rukun-contract";
import { stringResource } from "../../resources/messages/strings.ts";
import { PersonLink } from "../shared/avatar.ts";
import { Type } from "../theme/theme.ts";
import { ConversationAvatar } from "./conversation-avatar.ts";

/** Picture, name, and whether someone is there. Fills the row up to the buttons. */
export const ConversationTitle = (conversation: Conversation | undefined, avatarSize: number) => {
  Row({ modifier: Modifier.weight(1), verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(8) }, () => {
    if (!conversation) return Skeleton({ width: 140, height: 14 });
    const [person] = conversation.others;
    ConversationAvatar(conversation, avatarSize);
    Column({ as: "h2", modifier: Modifier.weight(1) }, () => {
      if (conversation.isGroup || !person) Text(conversation.title, { style: Type.strong, maxLines: 1 });
      else PersonLink(person, Modifier.fillMaxWidth().css({ display: "block", overflow: "hidden", "text-overflow": "ellipsis", "white-space": "nowrap" }));
      if (conversation.isGroup) Text(stringResource("group_size", conversation.others.length + 1), { style: Type.small, color: Colors.muted });
      else if (person?.isOnline) Text(stringResource("active_now"), { style: Type.small, color: Colors.muted });
    });
  });
};
