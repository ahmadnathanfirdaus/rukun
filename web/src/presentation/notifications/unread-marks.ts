import { Modifier, type ModifierChain } from "compose-typescript";
import { Badge, Colors } from "compose-typescript/ui";
import { Tones } from "../theme/theme.ts";

const corner = Modifier.position("absolute", { top: -4, right: -4 }).css({ "pointer-events": "none" });

/** Red number. Whatever it belongs to already says the number, so this is decorative. White in both color modes, like the red. */
export const UnreadCount = (count: number, modifier: ModifierChain = Modifier) =>
  Badge({ count, color: Tones.badge, contentColor: "#fff", modifier: modifier.attr("aria-hidden", "true") });

/** The same on the corner of a header button. */
export const UnreadBadge = (count: number) => UnreadCount(count, corner);

/** Blue dot at the end of an unread row. */
export const UnreadDot = () => Badge({ color: Colors.primary, modifier: Modifier.size(12) });
