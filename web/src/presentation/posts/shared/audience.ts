import { Icon } from "compose-typescript";
import type { Audience } from "rukun-contract";
import { stringResource } from "../../../resources/posts/strings.ts";
import { Icons } from "../../shared/icons.ts";

const ICON = { public: Icons.globe, friends: Icons.friends, only_me: Icons.lock, group: Icons.groups };

/** Small icon next to the time. Posts in a group are seen by its members. */
export const AudienceIcon = (audience: Audience | "group") => {
  Icon(ICON[audience], { size: 14, contentDescription: stringResource(`audience_${audience}`) });
};
