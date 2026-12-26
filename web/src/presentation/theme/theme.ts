import type { TextStyle } from "compose-typescript";
import { Colors, composeUiTheme } from "compose-typescript/ui";

export const theme = composeUiTheme({
  fonts: { body: "system-ui,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif" },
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
});

/** Colors beyond the framework roles. */
export const Tones = {
  /** Selected menu items and soft buttons in the primary color. Text on it is Colors.onPrimaryContainer. */
  primarySoft: Colors.primaryContainer,
  hover: "light-dark(#f0f2f5, #33373d)",
  /** Unread badges. */
  badge: "#e02d3c",
  online: "#2fa84f",
  shadow: "0 1px 2px light-dark(rgb(0 0 0 / 0.12), rgb(0 0 0 / 0.4))",
  popup: "0 8px 28px rgb(0 0 0 / 0.24)",
} as const;

export const Type = {
  page: { fontSize: "1.5rem", fontWeight: 700, lineHeight: 1.2 },
  section: { fontSize: "1.25rem", fontWeight: 700, lineHeight: 1.25 },
  title: { fontSize: "1.0625rem", fontWeight: 600, lineHeight: 1.3 },
  body: { fontSize: "0.9375rem", lineHeight: 1.34 },
  strong: { fontSize: "0.9375rem", fontWeight: 600, lineHeight: 1.34 },
  small: { fontSize: "0.8125rem", lineHeight: 1.3 },
} satisfies Record<string, TextStyle>;

export const HEADER_HEIGHT = 56;
export const BOTTOM_BAR_HEIGHT = 56;
