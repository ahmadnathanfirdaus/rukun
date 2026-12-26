import { Alignment, Arrangement, Box, Modifier, Row, type Content } from "compose-typescript";
import { Colors, SkeletonListItem } from "compose-typescript/ui";
import { PartFailed } from "../notifications/part-failed.ts";
import { BOTTOM_BAR_HEIGHT, Tones } from "../theme/theme.ts";
import { KEYBOARD_INSET, followKeyboard } from "./keyboard-inset.ts";

const area = followKeyboard.position("fixed", { right: 16, bottom: `max(calc(${BOTTOM_BAR_HEIGHT}px + env(safe-area-inset-bottom)), ${KEYBOARD_INSET})` })
  .zIndex(30).css({ display: "none", "pointer-events": "none" }).md((m) => m.css({ display: "flex" })).lg((m) => m.css({ bottom: KEYBOARD_INSET }));

/** Where chat windows stand: above the tab bar, which is at the bottom until the screen is wide enough for it to move to the header. */
export const DockRow = (content: Content) => {
  Row({ modifier: area, verticalAlignment: Alignment.Bottom, horizontalArrangement: Arrangement.spacedBy(8) }, content);
};
export const dockFrame = Modifier.css({ "pointer-events": "auto", "border-radius": "8px 8px 0 0" }).background(Colors.surface).shadow(Tones.popup);
export const windowFrame = dockFrame.width(328).height("min(455px, calc(100dvh - 140px))");

/** While the code of the windows is on its way. */
export const WindowPlaceholder = () => {
  DockRow(() => Box({ modifier: windowFrame.padding(8).attr("aria-hidden", "true") }, () => SkeletonListItem({ avatarSize: 34 })));
};
export const WindowFailed = (error: unknown, retry: () => void) => {
  DockRow(() => Box({ modifier: windowFrame }, () => PartFailed(error, retry)));
};
