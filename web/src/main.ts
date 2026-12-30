import { createApp } from "compose-typescript";
import { configureLog, logErrors } from "compose-typescript/log";
import { deviceSettings } from "./di/device.ts";
import { AppShell } from "./presentation/shell/app-shell.ts";
import { startAddress } from "./presentation/shell/start-address.ts";
import { globalStyles } from "./presentation/theme/global-styles.ts";
import { rukun, theme } from "./presentation/theme/theme.ts";
import { LOCALES } from "./resources/locales.ts";

configureLog({ level: "i" });
logErrors();

// This file also runs while building, where there is no address.
const elsewhere = typeof location === "undefined" ? null : startAddress(location, deviceSettings.current.value.language);
if (elsewhere) history.replaceState(history.state, "", elsewhere);

export default createApp({
  rendering: "browser",
  pages: import.meta.glob("./presentation/pages/**/*.ts"),
  layout: (page) => AppShell(page),
  i18n: { locales: LOCALES },
  site: { name: "Rukun" },
  theme,
  themes: [rukun],
  globalStyles,
});
