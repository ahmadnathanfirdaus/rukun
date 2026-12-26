import { LocalRouter, type PageMetaBuilder, type PageProps } from "compose-typescript";
import { getString, stringResource } from "../../../resources/help/strings.ts";
import { findArticle } from "../../help/articles.ts";
import { HelpArticle } from "../../help/help-screen.ts";
import { EmptyState } from "../../shared/states.ts";

export const meta: PageMetaBuilder = ({ locale }) => ({ title: `${getString(locale, "title")} | Rukun` });

const HelpArticlePage = ({ params }: PageProps) => {
  const article = findArticle(params.article);
  if (article) return HelpArticle(article);
  const router = LocalRouter.current;
  EmptyState({ as: "h1", icon: "help", title: stringResource("missing"), action: { label: stringResource("title"), onClick: () => router.navigate(router.href("/help")) } });
};
export default HelpArticlePage;
