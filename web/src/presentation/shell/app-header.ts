import { Alignment, Arrangement, Link, Modifier, Row } from "compose-typescript";
import { Colors, TopAppBar } from "compose-typescript/ui";
import type { Me } from "rukun-contract";
import { MessagesMenu } from "../messages/seams.ts";
import { NotificationsMenu } from "../notifications/seams.ts";
import { SearchBox } from "../search/seams.ts";
import { Tones } from "../theme/theme.ts";
import { AccountButton } from "./account-button.ts";
import { LogoMark } from "./logo.ts";
import { HeaderTabs } from "./main-navigation.ts";

export const AppHeader = (me: Me) => {
  TopAppBar({
    variant: "centerAligned", scrolledColor: Colors.surface, modifier: Modifier.shadow(Tones.shadow),
    navigationIcon: () => {
      Link({ href: "/", contentDescription: "Rukun", modifier: Modifier.css({ display: "flex", "flex-shrink": "0", "margin-inline-end": "4px" }) }, () => LogoMark(40));
      SearchBox();
    },
    title: HeaderTabs,
    actions: () => Row({ verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(8) }, () => {
      MessagesMenu();
      NotificationsMenu();
      AccountButton(me);
    }),
  });
};
