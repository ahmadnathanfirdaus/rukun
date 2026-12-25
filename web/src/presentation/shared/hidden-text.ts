import { Element, Modifier } from "compose-typescript";

export const hiddenLook = Modifier.css({
  position: "absolute", width: "1px", height: "1px", overflow: "hidden", "clip-path": "inset(50%)", "white-space": "nowrap",
});

/** Read by screen readers only. The parent needs position("relative") inside scrolling lists. */
export const HiddenText = (text: string, as: "span" | "h1" = "span") => {
  Element(as, { modifier: hiddenLook, text });
};
