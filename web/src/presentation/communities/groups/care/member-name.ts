import { Alignment, Arrangement, Row } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import type { ManagedMember } from "rukun-contract";
import { stringResource } from "../../../../resources/communities/group-care/strings.ts";
import { Avatar, PersonLink } from "../../../shared/avatar.ts";
import { Type } from "../../../theme/theme.ts";

export const MemberName = ({ person }: ManagedMember) => {
  Row({ verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(10) }, () => {
    Avatar(person, { size: 32 });
    PersonLink(person);
  });
};

export const RoleLabel = (isAdmin: boolean) => Text(stringResource(isAdmin ? "role_admin" : "role_member"), { style: isAdmin ? Type.strong : Type.body, color: isAdmin ? Colors.primaryText : undefined });
