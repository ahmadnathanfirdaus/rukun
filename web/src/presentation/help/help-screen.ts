import { Arrangement, Column, Element, Icon, Modifier, key, visibleIn, type Content } from "compose-typescript";
import { Accordion, Breadcrumbs, NavigationDrawerItem, PermanentNavigationDrawer, Text } from "compose-typescript/ui";
import { stringResource } from "../../resources/help/strings.ts";
import { Card } from "../shared/card.ts";
import { Icons } from "../shared/icons.ts";
import { TitleOf } from "../shared/page-title.ts";
import { Type } from "../theme/theme.ts";
import { ARTICLES, type Article } from "./articles.ts";

const QUESTIONS = ["delete", "unfriend", "cancel_event", "photos"] as const;

/** All subjects, and what people ask most. */
export const HelpOverview = () => {
  HelpFrame(null, () => {
    Text(stringResource("title"), { as: "h1", style: Type.page });
    // On wide screens the same links are at the side already.
    Element("nav", { modifier: Modifier.fillMaxWidth().then(visibleIn({ until: "lg" })).semantics(stringResource("subjects")) }, () => Card(() => Subjects(null), Modifier.padding(8)));
    Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(10) }, () => {
      Text(stringResource("questions"), { as: "h2", style: Type.section });
      for (const question of QUESTIONS) {
        key(question, () => Accordion({ title: stringResource(`ask_${question}`), group: "help" }, () => Text(stringResource(`answer_${question}`), { as: "p", style: Type.body })));
      }
    });
  });
};

export const HelpArticle = (article: Article) => {
  const title = stringResource(article.title);
  TitleOf(title);
  HelpFrame(article, () => {
    Breadcrumbs({
      label: stringResource("path"), moreLabel: stringResource("path_more"),
      items: [{ label: stringResource("home"), href: "/", icon: () => Icon(Icons.home, { size: 16 }), hideLabel: true }, { label: stringResource("title"), href: "/help" }, { label: title }],
    });
    Card(() => {
      Text(title, { as: "h1", style: Type.page });
      article.body();
    }, Modifier.padding(20));
  });
};

const Subjects = (open: Article | null) => {
  for (const article of ARTICLES) {
    key(article.id, () => NavigationDrawerItem({ href: `/help/${article.id}`, label: stringResource(article.title), icon: () => Icon(article.icon), selected: article === open }));
  }
};

const HelpFrame = (open: Article | null, content: Content) => {
  Element("div", { modifier: Modifier.fillMaxWidth().lg((m) => m.css({ display: "flex" })) }, () => {
    PermanentNavigationDrawer({ label: stringResource("subjects"), width: 300, modifier: visibleIn({ from: "lg" }) }, () => Subjects(open));
    Column({
      modifier: Modifier.weight(1).widthIn({ max: 760 }).padding({ vertical: 20 }).css({ "padding-inline": "clamp(12px, 3vw, 40px)" }), verticalArrangement: Arrangement.spacedBy(16),
    }, content);
  });
};
