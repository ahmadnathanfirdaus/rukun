import { Box, Element, Icon, LocalRouter, Modifier, mutableStateOf, remember, rememberColorMode, setColorMode } from "compose-typescript";
import { Colors, Divider, DropdownMenu, DropdownMenuItem, Text } from "compose-typescript/ui";
import type { Me } from "rukun-contract";
import { session } from "../../di/session.ts";
import { stringResource } from "../../resources/shell/strings.ts";
import { Avatar } from "../shared/avatar.ts";
import { Icons } from "../shared/icons.ts";
import { Type } from "../theme/theme.ts";

const MOON = "M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z";

export const AccountMenu = (me: Me) => {
  const expanded = remember(() => mutableStateOf(false));
  const router = LocalRouter.current;
  const mode = rememberColorMode();
  const close = () => { expanded.value = false; };
  const go = (path: string) => { close(); router.navigate(router.href(path)); };

  const Item = (icon: string | string[], label: string, onClick: () => void) =>
    DropdownMenuItem({ onClick }, () => {
      Icon(icon);
      Text(label, { style: Type.body });
    });

  Box({ modifier: Modifier.position("relative") }, () => {
    Element("button", {
      modifier: Modifier.css({ border: "0", padding: "0", background: "none", cursor: "pointer", display: "block" }).borderRadius("50%"),
      attrs: { type: "button", "aria-label": stringResource("account_menu"), "aria-haspopup": "menu", "aria-expanded": String(expanded.value) },
      on: { click: () => { expanded.value = !expanded.value; } },
    }, () => Avatar(me));
    DropdownMenu({
      expanded: expanded.value, onDismissRequest: close, label: stringResource("account_menu"), align: "end", modifier: Modifier.widthIn({ min: 280 }),
    }, () => {
      DropdownMenuItem({ onClick: () => go(`/${me.username}`) }, () => {
        Avatar(me);
        Element("span", { modifier: Modifier.css({ display: "grid" }) }, () => {
          Text(me.name, { style: Type.strong });
          Text(stringResource("account_profile"), { style: Type.small, color: Colors.muted });
        });
      });
      Divider({ modifier: Modifier.margin({ vertical: 6 }) });
      Item(Icons.bookmark, stringResource("account_saved"), () => go("/saved"));
      Item(Icons.settings, stringResource("account_settings"), () => go("/settings"));
      const dark = mode === "dark" || (mode === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
      Item(MOON, stringResource(dark ? "account_light" : "account_dark"), () => { setColorMode(dark ? "light" : "dark"); close(); });
      Item(Icons.logout, stringResource("account_sign_out"), () => void session.signOut());
    });
  });
};
