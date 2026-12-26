import { Box, Element, Image, Link, Modifier, type ModifierChain } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import type { UserSummary } from "rukun-contract";
import { Tones, Type } from "../theme/theme.ts";

type Person = Pick<UserSummary, "name" | "avatarUrl" | "isOnline">;

/** Round picture with an optional green dot. The name is always next to it, so the picture itself is decorative. */
export const Avatar = (person: Person, p: { size?: number; showOnline?: boolean; modifier?: ModifierChain } = {}) => {
  const size = p.size ?? 40;
  Box({ modifier: Modifier.position("relative").size(size).css({ "flex-shrink": "0" }).then(p.modifier) }, () => {
    Image({
      src: person.avatarUrl, contentDescription: "", width: size, height: size, contentScale: "cover",
      modifier: Modifier.size(size).borderRadius("50%").background(Colors.surfaceVariant),
    });
    if (p.showOnline && person.isOnline) {
      const dot = Math.max(10, Math.round(size / 4));
      Element("span", {
        modifier: Modifier.position("absolute", { right: 0, bottom: 0 }).size(dot).borderRadius("50%")
          .background(Tones.online).border(2, Colors.surface),
      });
    }
  });
};

/** Name that opens the profile. */
export const PersonLink = (person: Pick<UserSummary, "name" | "username">, modifier?: ModifierChain) => {
  Link({
    href: `/${person.username}`,
    modifier: Modifier.color("inherit").css({ "text-decoration": "none" }).hover((m) => m.css({ "text-decoration": "underline" })).then(modifier),
  }, () => Text(person.name, { style: Type.strong }));
};

/** Picture that opens the profile. Skipped by the keyboard and screen readers, because the name next to it does the same. */
export const AvatarLink = (person: UserSummary, p: { size?: number; showOnline?: boolean } = {}) => {
  Link({ href: `/${person.username}`, modifier: Modifier.attr("tabindex", -1).attr("aria-hidden", "true").css({ "flex-shrink": "0" }) }, () => Avatar(person, p));
};
