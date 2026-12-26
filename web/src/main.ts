import { createApp } from "compose-typescript";
import { configureLog, logErrors } from "compose-typescript/log";
import { AppShell } from "./presentation/shell/app-shell.ts";
import { globalStyles } from "./presentation/theme/global-styles.ts";
import { rukun, theme } from "./presentation/theme/theme.ts";
import { LOCALES } from "./resources/locales.ts";

configureLog({ level: "i" });
logErrors();

export default createApp({
  rendering: "app",
  pages: import.meta.glob("./presentation/pages/**/*.ts"),
  layout: (page) => AppShell(page),
  i18n: { locales: LOCALES },
  site: { name: "Rukun" },
  theme,
  themes: [rukun],
  globalStyles,
});
