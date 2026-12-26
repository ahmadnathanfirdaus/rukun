import { defineTheme } from "compose-typescript";
import { Colors, composeUiTheme } from "compose-typescript/ui";

const FONT = "system-ui,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

/** Compose UI with the colors and corners of Rukun. */
export const theme = composeUiTheme({
  fonts: { body: FONT },
  colors: {
    background: { light: "#f0f2f5", dark: "#18191b" },
    surface: { light: "#ffffff", dark: "#23262b" },
    surfaceVariant: { light: "#e4e6eb", dark: "#383c42" },
    onSurface: { light: "#1a1d21", dark: "#e6e8eb" },
    muted: { light: "#5f646b", dark: "#a9aeb5" },
    outline: { light: "#d3d7dc", dark: "#3f444a" },
    primary: { light: "#1668e3", dark: "#4c9bff" },
    onPrimary: { light: "#ffffff", dark: "#0b1b33" },
    secondary: { light: "#1a1d21", dark: "#e6e8eb" },
    onSecondary: { light: "#ffffff", dark: "#18191b" },
    error: { light: "#c5221f", dark: "#ff8a80" },
    success: { light: "#1f7a34", dark: "#6fd387" },
    primaryContainer: { light: "#e5effd", dark: "#263a58" },
    onPrimaryContainer: { light: "#115fd3", dark: "#6aacff" },
    secondaryContainer: { light: "#e4e6eb", dark: "#383c42" },
    onSecondaryContainer: { light: "#1a1d21", dark: "#e6e8eb" },
  },
  components: {
    card: { shape: 8 },
    navigationBarItem: { shape: 8 },
    navigationRailItem: { shape: 8 },
  },
});

/** What Rukun needs beyond Compose UI: a few colors, and text as small as people know it from other social networks. */
export const { theme: rukun } = defineTheme({
  name: "rukun",
  colors: {
    /** Rows and links under the pointer. */
    hover: { light: "#f0f2f5", dark: "#33373d" },
    /** Unread badges. White on it is readable in both modes. */
    badge: "#d6263a",
    online: "#2fa84f",
    /** Stars of a rating. */
    star: { light: "#a35c00", dark: "#f3b74f" },
  },
  shadows: {
    card: "0 1px 2px light-dark(rgb(0 0 0 / 0.12), rgb(0 0 0 / 0.4))",
    popup: "0 8px 28px rgb(0 0 0 / 0.24)",
  },
  text: {
    page: { size: "1.5rem", weight: 700, line: 1.2 },
    section: { size: "1.25rem", weight: 700, line: 1.25 },
    title: { size: "1.0625rem", weight: 600, line: 1.3 },
    body: { size: "0.9375rem", line: 1.34 },
    strong: { size: "0.9375rem", weight: 600, line: 1.34 },
    small: { size: "0.8125rem", line: 1.3 },
  },
});

export const Tones = {
  ...rukun.colors,
  /** Selected menu items and soft buttons in the primary color. Text on it is Colors.onPrimaryContainer. */
  primarySoft: Colors.primaryContainer,
  shadow: rukun.shadows.card,
  popup: rukun.shadows.popup,
} as const;
export const Type = rukun.text;

export const HEADER_HEIGHT = 56;
export const BOTTOM_BAR_HEIGHT = 56;
