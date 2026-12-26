import { mix, type Content } from "compose-typescript";
import { Colors, ComposeUiTheme } from "compose-typescript/ui";
import type { GroupAccent } from "rukun-contract";

/** For light and for dark pages. White on the first and the dark text of Rukun on the second have at least 4.5:1. */
export const ACCENT_COLORS: Record<GroupAccent, { light: string; dark: string }> = {
  blue: { light: "#1668e3", dark: "#4c9bff" },
  teal: { light: "#0b7285", dark: "#5cc3d3" },
  green: { light: "#1f7a34", dark: "#6fd387" },
  orange: { light: "#a8481a", dark: "#f0a36b" },
  red: { light: "#c2323a", dark: "#ff9b9b" },
  purple: { light: "#7b3fc4", dark: "#c3a0ff" },
};

/** Everything inside has the color of the group, dialogs and menus included. Without one it stays as it is in Rukun. */
export const GroupTheme = (accent: GroupAccent | null, content: Content) => {
  if (!accent) return content();
  const { light, dark } = ACCENT_COLORS[accent];
  ComposeUiTheme({
    colors: {
      primary: { light, dark },
      primaryText: { light, dark },
      primaryContainer: { light: mix(light, 13, Colors.surface), dark: mix(dark, 22, Colors.surface) },
      onPrimaryContainer: { light: mix(light, 82, "black"), dark },
    },
  }, content);
};
