import type { PageMetaBuilder, PageProps } from "compose-typescript";
import { postServices } from "../../di/posts.ts";
import { getString } from "../../resources/posts/strings.ts";
import { SavedScreen } from "../posts/feed/saved-screen.ts";
import { CenterColumn } from "../shared/columns.ts";

export const meta: PageMetaBuilder = ({ locale }) => ({ title: `${getString(locale, "saved_title")} | Rukun` });

const SavedPage = (_p: PageProps) => {
  CenterColumn(() => SavedScreen(postServices));
};
export default SavedPage;
