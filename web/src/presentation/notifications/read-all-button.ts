import { Modifier, rememberLocale } from "compose-typescript";
import { Button, Colors, Text } from "compose-typescript/ui";
import { getString } from "../../resources/common/strings.ts";
import { stringResource } from "../../resources/notifications/strings.ts";
import { messages } from "../shell/locals.ts";
import type { NotificationStore } from "./notification-store.ts";

export const ReadAllButton = (store: NotificationStore) => {
  const locale = rememberLocale();
  if (!store.list.items.some((n) => !n.isRead)) return;
  Button({
    variant: "text",
    modifier: Modifier.heightIn({ min: 36 }).padding({ horizontal: 8, vertical: 4 }).color(Colors.primary).css({ "font-size": "0.875rem" }),
    onClick: async () => {
      if (!(await store.readAll())) messages.show(getString(locale, "action_failed"));
    },
  }, () => Text(stringResource("read_all")));
};
