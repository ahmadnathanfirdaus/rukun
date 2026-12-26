import { Icon, Row } from "compose-typescript";
import { BulletList, LinkButton, NumberedList, Table, Text } from "compose-typescript/ui";
import { stringResource } from "../../resources/help/strings.ts";
import { Icons } from "../shared/icons.ts";
import { ShortcutTable } from "../shell/shortcut-list.ts";
import { Type } from "../theme/theme.ts";

const Paragraph = (text: string) => Text(text, { as: "p", style: Type.body });
const Heading = (text: string) => Text(text, { as: "h2", style: Type.title });
const Item = (text: string) => Text(text, { as: "li", style: Type.body });
/** To the page the article is about. */
const Go = (href: string, label: string) => Row(() => LinkButton({ href, variant: "tonal", size: "small", trailingIcon: () => Icon(Icons.chevronRight, { size: 16 }) }, () => Text(label)));

export const FriendsArticle = () => {
  Paragraph(stringResource("friends_intro"));
  Heading(stringResource("friends_code"));
  NumberedList(() => {
    Item(stringResource("friends_step1"));
    Item(stringResource("friends_step2"));
    Item(stringResource("friends_step3"));
  });
  Go("/friends/code", stringResource("friends_go"));
};

export const AudienceArticle = () => {
  const [yes, no] = [stringResource("yes"), stringResource("no")];
  const rows = [
    { id: "public", name: stringResource("audience_public"), friends: yes, everyone: yes, group: "–" },
    { id: "friends", name: stringResource("audience_friends"), friends: yes, everyone: no, group: "–" },
    { id: "only_me", name: stringResource("audience_only_me"), friends: no, everyone: no, group: "–" },
    { id: "open", name: stringResource("audience_open_group"), friends: yes, everyone: yes, group: yes },
    { id: "private", name: stringResource("audience_private_group"), friends: no, everyone: no, group: yes },
  ];
  Paragraph(stringResource("audience_intro"));
  Table({
    caption: stringResource("audience_caption"), rows, rowKey: (row) => row.id,
    columns: [
      { header: stringResource("audience_choice"), cell: (row) => row.name },
      { header: stringResource("audience_your_friends"), cell: (row) => row.friends },
      { header: stringResource("audience_members"), cell: (row) => row.group },
      { header: stringResource("audience_everyone"), cell: (row) => row.everyone },
    ],
  });
  Paragraph(stringResource("audience_change"));
};

export const GroupsArticle = () => {
  Paragraph(stringResource("groups_intro"));
  BulletList(() => {
    Item(stringResource("groups_requests"));
    Item(stringResource("groups_members"));
    Item(stringResource("groups_colors"));
  });
  Heading(stringResource("groups_reports"));
  Paragraph(stringResource("groups_reports_who"));
  Paragraph(stringResource("groups_reports_after"));
  Go("/groups", stringResource("groups_go"));
};

export const SellingArticle = () => {
  Paragraph(stringResource("selling_intro"));
  NumberedList(() => {
    Item(stringResource("selling_step1"));
    Item(stringResource("selling_step2"));
    Item(stringResource("selling_step3"));
    Item(stringResource("selling_step4"));
  });
  Heading(stringResource("selling_safe"));
  BulletList(() => {
    Item(stringResource("selling_meet"));
    Item(stringResource("selling_pay"));
    Item(stringResource("selling_check"));
  });
  Go("/marketplace", stringResource("selling_go"));
};

export const AlertsArticle = () => {
  Paragraph(stringResource("alerts_intro"));
  Paragraph(stringResource("alerts_quiet"));
  Paragraph(stringResource("alerts_closed"));
  Go("/settings", stringResource("settings_go"));
};

export const KeyboardArticle = () => {
  Paragraph(stringResource("keyboard_intro"));
  ShortcutTable();
  Paragraph(stringResource("keyboard_menus"));
  Heading(stringResource("keyboard_text"));
  Paragraph(stringResource("keyboard_text_body"));
  Go("/settings", stringResource("settings_go"));
};
