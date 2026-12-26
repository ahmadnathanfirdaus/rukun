import { Alignment, Arrangement, Image, Modifier, Row, key } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import type { PersonCard } from "rukun-contract";
import { Type } from "../theme/theme.ts";
import { rememberMutualText } from "./people-texts.ts";

/** Up to three overlapping pictures and the number of mutual friends. Nothing when there are none. */
export const MutualFriends = (person: Pick<PersonCard, "mutualFriendCount" | "mutualAvatars">, size = 18) => {
  if (!person.mutualFriendCount) return;
  Row({ verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(6) }, () => {
    if (person.mutualAvatars.length) {
      Row({ modifier: Modifier.css({ "flex-shrink": "0" }) }, () => {
        for (const [i, src] of person.mutualAvatars.slice(0, 3).entries()) {
          key(i, () => Image({
            src, contentDescription: "", width: size, height: size, contentScale: "cover",
            modifier: Modifier.size(size).borderRadius("50%").css({ "box-shadow": `0 0 0 2px ${Colors.surface}` }).margin({ left: i ? -6 : 0 }),
          }));
        }
      });
    }
    Text(rememberMutualText(person.mutualFriendCount), { style: Type.small, color: Colors.muted });
  });
};
