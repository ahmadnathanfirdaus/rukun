import { createApp } from "compose-typescript";
import { AppShell } from "./presentation/shell/app-shell.ts";
import { theme } from "./presentation/theme/theme.ts";
import { LOCALES } from "./resources/locales.ts";

export default createApp({
  rendering: "app",
  pages: import.meta.glob("./presentation/pages/**/*.ts"),
  layout: (page) => AppShell(page),
  i18n: { locales: LOCALES },
  site: { name: "Rukun" },
  theme,
});
