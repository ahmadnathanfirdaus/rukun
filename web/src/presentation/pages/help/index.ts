import type { PageMetaBuilder, PageProps } from "compose-typescript";
import { getString } from "../../../resources/help/strings.ts";
import { HelpOverview } from "../../help/help-screen.ts";

export const meta: PageMetaBuilder = ({ locale }) => ({ title: `${getString(locale, "title")} | Rukun` });

const HelpPage = (_p: PageProps) => HelpOverview();
export default HelpPage;
