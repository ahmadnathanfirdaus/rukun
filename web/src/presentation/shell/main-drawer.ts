import { Column, Icon, Link, Row, Alignment, Arrangement, rememberIsCurrentPath } from "compose-typescript";
import { Colors, HorizontalDivider, ModalNavigationDrawer, NavigationDrawerItem, Text } from "compose-typescript/ui";
import type { Me } from "rukun-contract";
import { session } from "../../di/session.ts";
import { stringResource } from "../../resources/shell/menu/strings.ts";
import { GroupShortcuts } from "../communities/seams.ts";
import { Avatar } from "../shared/avatar.ts";
import { ActionButton } from "../shared/buttons.ts";
import { Icons } from "../shared/icons.ts";
import { Modifier } from "../theme/modifier.ts";
import { Type } from "../theme/theme.ts";

/** Everything that has no place in the bar at the bottom. */
export const MainDrawer = ({ me, open, onDismiss }: { me: Me; open: boolean; onDismiss: () => void }) => {
  ModalNavigationDrawer({ open, onDismissRequest: onDismiss, label: stringResource("account") }, () => {
    Link({ href: `/${me.username}`, modifier: Modifier.plainLink().quietRow().fillMaxWidth() }, () => {
      Row({ verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(12) }, () => {
        Avatar(me, { size: 48 });
        Column({ modifier: Modifier.weight(1) }, () => {
          Text(me.name, { style: Type.strong });
          Text(stringResource("profile"), { style: Type.small, color: Colors.muted });
        });
      });
    });
    HorizontalDivider({ modifier: Modifier.margin({ vertical: 8 }) });
    Place("/friends/code", stringResource("friend_code"), Icons.qr);
    Place("/saved", stringResource("saved"), Icons.bookmark);
    Place("/settings", stringResource("settings"), Icons.settings);
    Place("/help", stringResource("help"), Icons.help);
    HorizontalDivider({ modifier: Modifier.margin({ vertical: 8 }) });
    if (open) GroupShortcuts();
    ActionButton({ label: stringResource("sign_out"), icon: Icons.logout, onClick: () => void session.signOut(), modifier: Modifier.fillMaxWidth().css({ "margin-top": "auto" }) });
  });
};

const Place = (href: string, label: string, icon: string | string[]) =>
  NavigationDrawerItem({ href, label, icon: () => Icon(icon), selected: rememberIsCurrentPath(href) });
