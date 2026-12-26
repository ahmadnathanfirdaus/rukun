import type { Language } from "rukun-contract";
import { DEFAULT_LOCALE, LOCALES, addressIn } from "../../resources/locales.ts";

const hasPrefix = (path: string): boolean => LOCALES.some((locale) => locale !== DEFAULT_LOCALE && (path === `/${locale}` || path.startsWith(`/${locale}/`)));

/**
 * Where a visit that begins at this address goes in the language that was chosen on this device, or null when it is fine as
 * it is. An address that names its language keeps it.
 */
export const startAddress = ({ pathname, search, hash }: Pick<Location, "pathname" | "search" | "hash">, chosen: Language | null): string | null =>
  !chosen || chosen === DEFAULT_LOCALE || hasPrefix(pathname) ? null : addressIn(pathname, chosen) + search + hash;
