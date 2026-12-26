import { Modifier } from "compose-typescript";
import { Tooltip } from "compose-typescript/ui";
import { RoundButton } from "../shared/buttons.ts";

/** Round button with only an icon, which says what it does on hover, focus, and a long press. */
export const IconAction = (p: Parameters<typeof RoundButton>[0]) => {
  Tooltip({ text: p.label }, () => RoundButton(p));
};

/** For an IconAction on top of something in a Box. The Box only stacks its own children, and here the tooltip is in between. */
export const onTop = Modifier.css({ "grid-area": "stack" });
