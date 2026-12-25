import { Colors, type TextStyle, type Theme } from "compose-typescript";

export const theme: Theme = {
  fontFamily: "system-ui,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif",
  light: {
    background: "#f0f2f5", surface: "#ffffff", surfaceVariant: "#e4e6eb", onSurface: "#1a1d21", muted: "#5f646b", outline: "#d3d7dc",
    primary: "#1668e3", onPrimary: "#ffffff", secondary: "#1a1d21", onSecondary: "#ffffff", error: "#c5221f", success: "#1f7a34",
    primaryContainer: "#e5effd", onPrimaryContainer: "#115fd3", secondaryContainer: "#e4e6eb", onSecondaryContainer: "#1a1d21",
  },
  dark: {
    background: "#18191b", surface: "#23262b", surfaceVariant: "#383c42", onSurface: "#e6e8eb", muted: "#a9aeb5", outline: "#3f444a",
    primary: "#4c9bff", onPrimary: "#0b1b33", secondary: "#e6e8eb", onSecondary: "#18191b", error: "#ff8a80", success: "#6fd387",
    primaryContainer: "#263a58", onPrimaryContainer: "#6aacff", secondaryContainer: "#383c42", onSecondaryContainer: "#e6e8eb",
  },
};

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
