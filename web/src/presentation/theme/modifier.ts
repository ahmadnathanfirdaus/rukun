import { extendModifier, type ModifierChain } from "compose-typescript";
import { Tones } from "./theme.ts";

/** Modifier with the looks that Rukun repeats. Everything else comes from compose-typescript. */
export const Modifier = extendModifier({
  /** A link that looks like the text or the card it is. */
  plainLink: (m: ModifierChain) => m.color("inherit").css({ "text-decoration": "none" }),
  /** A name or a title that can be opened. */
  titleLink: (m: ModifierChain) => m.color("inherit").css({ "text-decoration": "none" }).hover((h) => h.css({ "text-decoration": "underline" })),
  /** A row of a menu or a list that answers to the pointer. The outline stays inside, because such rows touch each other. */
  quietRow: (m: ModifierChain, padding = 8) => m.padding(padding).borderRadius(8).css({ "outline-offset": "-2px" }).hover((h) => h.background(Tones.hover)),
});
