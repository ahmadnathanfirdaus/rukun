import { DEFAULT_ALERT_SETTINGS, type AlertSettings, type AlertSettingsStorage } from "../../domain/notifications/alert-settings.ts";

const KEY = "rukun-alerts";
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

export const alertSettingsStorage: AlertSettingsStorage = {
  load: () => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "{}");
      const read = (name: Exclude<keyof AlertSettings, "pushUserId">) => (isRecord(saved) && typeof saved[name] === "boolean" ? saved[name] : DEFAULT_ALERT_SETTINGS[name]);
      return {
        hasSound: read("hasSound"), hasSystemNotifications: read("hasSystemNotifications"), isIntroDismissed: read("isIntroDismissed"),
        pushUserId: isRecord(saved) && typeof saved.pushUserId === "number" ? saved.pushUserId : null,
      };
    } catch {
      return DEFAULT_ALERT_SETTINGS; // blocked or damaged storage
    }
  },
  save: (settings) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(settings));
    } catch {
      // The choice still counts until the page is closed.
    }
  },
};
