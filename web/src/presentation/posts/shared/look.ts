import { Modifier } from "compose-typescript";
import { Colors } from "compose-typescript/ui";
import { Tones } from "../../theme/theme.ts";

const plain = Modifier.css({ border: "0", background: "none", cursor: "pointer", color: "inherit" });

/** One of the wide buttons under a post. */
export const barButton = plain
  .css({ display: "flex", width: "100%", "align-items": "center", "justify-content": "center", gap: "6px", "white-space": "nowrap" })
  .heightIn({ min: 40 }).padding({ horizontal: 4 }).borderRadius(6).hover((m) => m.background(Tones.hover));

/** Button that looks like a short piece of text. */
export const textButton = plain
  .css({ display: "inline-flex", "align-items": "center", gap: "6px", "text-align": "start" })
  .heightIn({ min: 28 }).padding({ horizontal: 4 }).borderRadius(4).hover((m) => m.css({ "text-decoration": "underline" }));

/** Clickable surface without a look of its own, such as a photo. */
export const bareButton = plain.css({ display: "block", padding: "0", overflow: "hidden", position: "relative" });

/** Round input used for comments and as the entrance to the composer. */
export const pill = Modifier.border(1, "transparent").background(Colors.background).borderRadius(20).padding({ horizontal: 14, vertical: 9 });
