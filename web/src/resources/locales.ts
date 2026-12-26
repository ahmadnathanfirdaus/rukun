import type { Language } from "rukun-contract";

/** Languages of the app, each by its own name; the first one is the default and has no prefix in addresses. */
export const LANGUAGES = [{ locale: "en", name: "English" }, { locale: "id", name: "Bahasa Indonesia" }] as const satisfies { locale: Language; name: string }[];
export const LOCALES: Language[] = LANGUAGES.map((language) => language.locale);
export const DEFAULT_LOCALE = LOCALES[0];
export const isLocale = (value: unknown): value is Language => LOCALES.includes(value as Language);

/** The language of the page, for texts that are asked for outside of composing. */
export const pageLanguage = (): Language => {
  const { lang } = document.documentElement;
  return isLocale(lang) ? lang : DEFAULT_LOCALE;
};
/** "/friends" in Indonesian is "/id/friends". Inside a composable, router.href() does the same. */
export const addressIn = (path: string, locale: Language): string => (locale === DEFAULT_LOCALE ? path : `/${locale}${path === "/" ? "" : path}`);
