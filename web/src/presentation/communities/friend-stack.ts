import { Alignment, Arrangement, Modifier, Row, key, rememberLocale } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import type { UserSummary } from "rukun-contract";
import { Avatar } from "../shared/avatar.ts";
import { Type } from "../theme/theme.ts";

/** Overlapping pictures and the names that go with them: "Ani, Budi, and Citra". The server sends only a handful, so there is no total. */
export const FriendStack = (people: UserSummary[]) => {
  if (!people.length) return;
  const names = new Intl.ListFormat(rememberLocale()).format(people.map((p) => p.name));
  Row({ wrap: true, verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(8) }, () => {
    Row({ modifier: Modifier.padding({ left: 8 }) }, () => {
      for (const person of people) {
        key(person.id, () => Avatar(person, { size: 32, modifier: Modifier.margin({ left: -8 }).border(2, Colors.surface).borderRadius("50%").css({ "box-sizing": "content-box" }) }));
      }
    });
    Text(names, { style: Type.body });
  });
};
