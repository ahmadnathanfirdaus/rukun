import { Alignment, Arrangement, Column, Modifier, Row, type Content } from "compose-typescript";
import type { PersonCard } from "rukun-contract";
import { AvatarLink, PersonLink } from "../shared/avatar.ts";
import { FriendButton } from "./friend-button.ts";
import { MutualFriends } from "./mutual-friends.ts";

/** Picture, name, mutual friends, and actions on one line. Without `actions` it shows a FriendButton. */
export const PersonRow = (person: PersonCard, actions?: Content) => {
  Row({
    modifier: Modifier.fillMaxWidth().padding({ vertical: 6 }), wrap: true,
    verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(12),
  }, () => {
    AvatarLink(person, { size: 56, showOnline: true });
    // Below this width the buttons move to a line of their own instead of squeezing the name.
    Column({ modifier: Modifier.css({ flex: "1 1 130px", "min-width": "0" }), verticalArrangement: Arrangement.spacedBy(2) }, () => {
      PersonLink(person);
      MutualFriends(person);
    });
    if (actions) actions();
    else FriendButton(person);
  });
};
