import { Link, type ModifierChain } from "compose-typescript";
import { Avatar as Picture, Text } from "compose-typescript/ui";
import type { UserSummary } from "rukun-contract";
import { Modifier } from "../theme/modifier.ts";
import { Type } from "../theme/theme.ts";

type Person = Pick<UserSummary, "name" | "avatarUrl" | "isOnline">;
interface AvatarOptions {
  size?: number;
  showOnline?: boolean;
  /** For the one at the top of a page. */
  priority?: boolean;
  modifier?: ModifierChain;
}

/** Somebody from the server. The name is always next to it, so the picture itself is decorative. */
export const Avatar = (person: Person, { showOnline, ...p }: AvatarOptions = {}) => {
  Picture({ name: person.name, src: person.avatarUrl, status: showOnline && person.isOnline ? "online" : undefined, decorative: true, ...p });
};

/** Name that opens the profile. */
export const PersonLink = (person: Pick<UserSummary, "name" | "username">, modifier?: ModifierChain) => {
  Link({ href: `/${person.username}`, modifier: Modifier.titleLink().then(modifier) }, () => Text(person.name, { style: Type.strong }));
};

/** Picture that opens the profile. Skipped by the keyboard and screen readers, because the name next to it does the same. */
export const AvatarLink = (person: UserSummary, p: { size?: number; showOnline?: boolean } = {}) => {
  Link({ href: `/${person.username}`, modifier: Modifier.attr("tabindex", -1).attr("aria-hidden", "true").css({ "flex-shrink": "0" }) }, () => Avatar(person, p));
};
