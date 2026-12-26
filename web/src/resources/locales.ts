/** Languages of the app, each by its own name; the first one is the default. */
export const LANGUAGES = [{ locale: "id", name: "Bahasa Indonesia" }, { locale: "en", name: "English" }] as const;
export const LOCALES: string[] = LANGUAGES.map((language) => language.locale);
