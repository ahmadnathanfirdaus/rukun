import type { GlobalStyles } from "compose-typescript";
import { Colors } from "compose-typescript/ui";

/** For what the browser draws itself, so it belongs to Rukun as well. Every Modifier wins from these. */
export const globalStyles: GlobalStyles = {
  "::selection": { background: Colors.primaryContainer, color: Colors.onPrimaryContainer },
  "input, textarea": { caretColor: Colors.primaryText },
  "*": { scrollbarColor: `${Colors.controlOutline} transparent` },
  // Numbers below each other line up.
  "table, time": { fontVariantNumeric: "tabular-nums" },
};
