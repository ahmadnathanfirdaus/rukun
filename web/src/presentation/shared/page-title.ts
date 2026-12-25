import { PageTitle } from "compose-typescript";

/** For pages about one thing: its name in the tab, in place of the name of the section that all of them share. */
export const TitleOf = (name: string | undefined) => PageTitle(name && `${name} | Rukun`);
