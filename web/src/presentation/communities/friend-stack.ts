import { Alignment, Arrangement, Modifier, Row, rememberLocale } from "compose-typescript";
import { AvatarGroup, Text } from "compose-typescript/ui";
import type { UserSummary } from "rukun-contract";
import { Type } from "../theme/theme.ts";

/** Overlapping pictures and the names that go with them: "Ani, Budi, and Citra". The server sends only a handful, so there is no total. */
export const FriendStack = (people: UserSummary[]) => {
  if (!people.length) return;
  const names = new Intl.ListFormat(rememberLocale()).format(people.map((p) => p.name));
  Row({ wrap: true, verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(8) }, () => {
    // The names stand next to it, so screen readers need not hear them twice.
    AvatarGroup({ label: names, size: 36, max: people.length, avatars: people.map(({ name, avatarUrl }) => ({ name, src: avatarUrl })), modifier: Modifier.attr("aria-hidden", "true") });
    Text(names, { style: Type.body });
  });
};
