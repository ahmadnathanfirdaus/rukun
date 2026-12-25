import type { PageMetaBuilder, PageProps } from "compose-typescript";
import { getString } from "../../../resources/people/settings/strings.ts";
import { PermissionsScreen } from "../../people/permissions-screen.ts";

export const meta: PageMetaBuilder = ({ locale }) => ({ title: `${getString(locale, "permissions_title")} | Rukun` });

const PermissionsPage = (_p: PageProps) => PermissionsScreen();
export default PermissionsPage;
