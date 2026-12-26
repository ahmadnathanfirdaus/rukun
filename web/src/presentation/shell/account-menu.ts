import { Column, Icon, LocalRouter, Modifier, key, rememberColorMode, rememberLocale, setColorMode, type ColorMode } from "compose-typescript";
import { Colors, HorizontalDivider, DropdownMenu, DropdownMenuGroup, DropdownMenuItem, DropdownMenuRadioItem, DropdownSubMenu, Text } from "compose-typescript/ui";
import type { Me } from "rukun-contract";
import { session } from "../../di/session.ts";
import { LANGUAGES } from "../../resources/locales.ts";
import { stringResource } from "../../resources/shell/menu/strings.ts";
import { Avatar } from "../shared/avatar.ts";
import { Icons } from "../shared/icons.ts";
import { Type } from "../theme/theme.ts";

const COLOR_MODES: readonly ColorMode[] = ["system", "light", "dark"];

export const AccountMenu = ({ me, expanded, onDismiss }: { me: Me; expanded: boolean; onDismiss: () => void }) => {
  const router = LocalRouter.current;
  const go = (path: string) => { onDismiss(); router.navigate(router.href(path)); };
  const Place = (icon: string | string[], label: string, path: string) =>
    DropdownMenuItem({ onClick: () => go(path), leadingIcon: () => Icon(icon) }, () => Text(label, { style: Type.body }));

  DropdownMenu({ expanded, onDismissRequest: onDismiss, label: stringResource("account"), align: "end", modifier: Modifier.widthIn({ min: 280 }) }, () => {
    DropdownMenuItem({ onClick: () => go(`/${me.username}`), leadingIcon: () => Avatar(me) }, () => Column(() => {
      Text(me.name, { style: Type.strong });
      Text(stringResource("profile"), { style: Type.small, color: Colors.muted });
    }));
    HorizontalDivider({ modifier: Modifier.margin({ vertical: 6 }) });
    Place(Icons.qr, stringResource("friend_code"), "/friends/code");
    Place(Icons.bookmark, stringResource("saved"), "/saved");
    HorizontalDivider({ modifier: Modifier.margin({ vertical: 6 }) });
    ColorModes(onDismiss);
    Languages(onDismiss);
    Place(Icons.settings, stringResource("settings"), "/settings");
    Place(Icons.help, stringResource("help"), "/help");
    HorizontalDivider({ modifier: Modifier.margin({ vertical: 6 }) });
    DropdownMenuItem({ onClick: () => void session.signOut(), leadingIcon: () => Icon(Icons.logout) }, () => Text(stringResource("sign_out"), { style: Type.body }));
  });
};

const ColorModes = (onDismiss: () => void) => {
  const mode = rememberColorMode();
  DropdownSubMenu({ label: stringResource("colors"), leadingIcon: () => Icon(Icons.moon) }, () => {
    DropdownMenuGroup({ label: stringResource("colors"), hideLabel: true }, () => {
      for (const each of COLOR_MODES) {
        key(each, () => DropdownMenuRadioItem({ selected: mode === each, onClick: () => { setColorMode(each); onDismiss(); } }, () => Text(stringResource(`colors_${each}`), { style: Type.body })));
      }
    });
  });
};

/** The same page in the other language. */
const Languages = (onDismiss: () => void) => {
  const router = LocalRouter.current;
  const current = rememberLocale();
  DropdownSubMenu({ label: stringResource("language"), leadingIcon: () => Icon(Icons.globe) }, () => {
    DropdownMenuGroup({ label: stringResource("language"), hideLabel: true }, () => {
      for (const { locale, name } of LANGUAGES) {
        key(locale, () => DropdownMenuRadioItem({ selected: locale === current, onClick: () => { onDismiss(); router.navigate(router.href(router.match.path, locale) + location.search); } }, () =>
          Text(name, { style: Type.body, modifier: Modifier.attr("lang", locale) })));
      }
    });
  });
};
