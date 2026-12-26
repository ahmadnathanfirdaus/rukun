import { Colors, Text } from "compose-typescript/ui";
import { Type } from "../theme/theme.ts";

/** Below the control it is about. */
export const Hint = (text: string) => Text(text, { as: "p", style: Type.small, color: Colors.muted });
