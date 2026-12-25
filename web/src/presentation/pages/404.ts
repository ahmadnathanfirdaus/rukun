import { LocalRouter } from "compose-typescript";
import { stringResource } from "../../resources/shell/strings.ts";
import { CenterColumn } from "../shared/columns.ts";
import { EmptyState } from "../shared/states.ts";
import { TitleOf } from "../shared/page-title.ts";

export const meta = { title: "Rukun", noindex: true };

const NotFoundPage = () => {
  const router = LocalRouter.current;
  TitleOf(stringResource("not_found_title"));
  CenterColumn(() => EmptyState({
    as: "h1", icon: "search",
    title: stringResource("not_found_title"),
    body: stringResource("not_found_body"),
    action: { label: stringResource("back_home"), onClick: () => router.navigate(router.href("/")) },
  }));
};
export default NotFoundPage;
