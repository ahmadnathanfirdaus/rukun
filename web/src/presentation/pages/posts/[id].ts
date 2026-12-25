import type { PageMetaBuilder, PageProps } from "compose-typescript";
import { postServices } from "../../../di/posts.ts";
import { getString } from "../../../resources/posts/strings.ts";
import { PostScreen } from "../../posts/feed/post-screen.ts";
import { CenterColumn } from "../../shared/columns.ts";

export const meta: PageMetaBuilder = ({ locale }) => ({ title: `${getString(locale, "feed_label")} | Rukun` });

const PostPage = ({ params }: PageProps) => {
  CenterColumn(() => PostScreen(Number(params.id), postServices), 680);
};
export default PostPage;
