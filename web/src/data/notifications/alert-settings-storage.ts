import { ALERT_TOPICS, DEFAULT_ALERT_SETTINGS, type AlertSettingsStorage, type QuietHours } from "../../domain/notifications/alert-settings.ts";

const KEY = "rukun-alerts";
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

const CLOCK = /^([01]\d|2[0-3]):[0-5]\d$/;
const readHours = (saved: unknown): QuietHours | null =>
  isRecord(saved) && typeof saved.from === "string" && typeof saved.to === "string" && CLOCK.test(saved.from) && CLOCK.test(saved.to) ? { from: saved.from, to: saved.to } : null;

export const alertSettingsStorage: AlertSettingsStorage = {
  load: () => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "{}");
      const read = (name: "hasSound" | "hasSystemNotifications" | "isIntroDismissed") => (isRecord(saved) && typeof saved[name] === "boolean" ? saved[name] : DEFAULT_ALERT_SETTINGS[name]);
      return {
        hasSound: read("hasSound"), hasSystemNotifications: read("hasSystemNotifications"), isIntroDismissed: read("isIntroDismissed"),
        pushUserId: isRecord(saved) && typeof saved.pushUserId === "number" ? saved.pushUserId : null,
        mutedTopics: isRecord(saved) && Array.isArray(saved.mutedTopics) ? ALERT_TOPICS.filter((topic) => (saved.mutedTopics as unknown[]).includes(topic)) : [],
        quietHours: isRecord(saved) ? readHours(saved.quietHours) : null,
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
