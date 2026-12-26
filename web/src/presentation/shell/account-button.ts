import { Box, Element, Modifier, lazyComposable, mutableStateOf, remember, screenFrom } from "compose-typescript";
import type { Me } from "rukun-contract";
import { stringResource } from "../../resources/shell/strings.ts";
import { Avatar } from "../shared/avatar.ts";
import { DialogMissing, OnceOpened, preloadOnIntent } from "../shared/on-demand.ts";

const AccountMenu = lazyComposable(() => import("./account-menu.ts").then((m) => m.AccountMenu), { error: DialogMissing });
const MainDrawer = lazyComposable(() => import("./main-drawer.ts").then((m) => m.MainDrawer), { error: DialogMissing });

/** The header keeps its height with large text, so what is in it does as well. */
const headerSize = Modifier.size("40px");

/** Opens a menu on wide screens, and a drawer with every other place of Rukun on narrow ones. */
export const AccountButton = (me: Me) => {
  const opened = remember(() => mutableStateOf<"menu" | "drawer" | null>(null));
  const close = () => { opened.value = null; };
  Box({ modifier: Modifier.position("relative").then(preloadOnIntent(AccountMenu)) }, () => {
    Element("button", {
      modifier: Modifier.css({ border: "0", padding: "0", background: "none", cursor: "pointer", display: "block" }).borderRadius("50%"),
      attrs: { type: "button", "aria-label": stringResource("account_menu"), "aria-haspopup": "true", "aria-expanded": String(opened.value !== null) },
      on: { click: () => { opened.value = opened.value ? null : matchMedia(screenFrom("lg")).matches ? "menu" : "drawer"; } },
    }, () => Avatar(me, { modifier: headerSize }));
    OnceOpened(opened.value === "menu", () => AccountMenu({ me, expanded: opened.value === "menu", onDismiss: close }));
  });
  OnceOpened(opened.value === "drawer", () => MainDrawer({ me, open: opened.value === "drawer", onDismiss: close }));
};
