import { Element, visuallyHidden } from "compose-typescript";

/** Read by screen readers only. The parent needs position("relative") inside scrolling lists. */
export const HiddenText = (text: string, as: "span" | "h1" = "span") => {
  Element(as, { modifier: visuallyHidden, text });
};
