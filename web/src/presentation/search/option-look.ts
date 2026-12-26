import { Alignment, Box, Icon, Modifier } from "compose-typescript";
import { Colors } from "compose-typescript/ui";

/** Shared by the options below the search field. */
export const OPTION_HEIGHT = 48;
export const optionLook = Modifier.css({ gap: "12px" }).heightIn({ min: OPTION_HEIGHT }).padding({ horizontal: 8, vertical: 4 });

export const OptionIcon = (icon: string | string[]) => {
  Box({ modifier: Modifier.size(36).borderRadius("50%").background(Colors.surfaceVariant).css({ "flex-shrink": "0" }), contentAlignment: Alignment.Center }, () => {
    Icon(icon, { size: 18 });
  });
};
