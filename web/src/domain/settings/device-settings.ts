import type { Language } from "rukun-contract";

/** What somebody chose on this device. It never goes to the server. */
export interface DeviceSettings {
  /** Size of all text, in percent of what the browser says. */
  textPercent: number;
  /** Single keys such as "/" for the search. They can get in the way of people who steer with their voice. */
  hasShortcuts: boolean;
  /** Rukun opens in this language. null as long as nobody chose one. */
  language: Language | null;
}
export const TEXT_PERCENT = { min: 90, max: 160, step: 10 };
export const DEFAULT_SETTINGS: DeviceSettings = { textPercent: 100, hasShortcuts: true, language: null };
const LANGUAGES: readonly unknown[] = ["en", "id"] satisfies Language[];

export interface DeviceSettingsStorage {
  read(): DeviceSettings;
  write(settings: DeviceSettings): void;
}

/** Whatever was stored, made safe to use. */
export const parseDeviceSettings = (stored: unknown): DeviceSettings => {
  const { textPercent, hasShortcuts, language } = (typeof stored === "object" && stored !== null ? stored : {}) as Partial<DeviceSettings>;
  return {
    textPercent: Number.isFinite(textPercent) ? Math.min(TEXT_PERCENT.max, Math.max(TEXT_PERCENT.min, Math.round(textPercent!))) : DEFAULT_SETTINGS.textPercent,
    hasShortcuts: typeof hasShortcuts === "boolean" ? hasShortcuts : DEFAULT_SETTINGS.hasShortcuts,
    language: LANGUAGES.includes(language) ? language! : DEFAULT_SETTINGS.language,
  };
};
