import { Modifier, type ModifierChain } from "compose-typescript";
import { Badge, Colors } from "compose-typescript/ui";
import { Tones } from "../theme/theme.ts";

/** Grows with the text, but not out of the bars it hangs on. */
const capped = Modifier.css({ "font-size": "min(0.75rem, 15px)", height: "1.65em", "line-height": "1.65em", "min-width": "1.65em" });

/** Red number. Whatever it belongs to already says the number, so this is decorative. White in both color modes, like the red. */
export const UnreadCount = (count: number, modifier?: ModifierChain) =>
  Badge({ count, color: Tones.badge, contentColor: "#fff", modifier: Modifier.attr("aria-hidden", "true").then(capped).then(modifier) });

/** Blue dot at the end of an unread row. */
export const UnreadDot = () => Badge({ color: Colors.primary, modifier: Modifier.size(12) });
