import { DEFAULT_SETTINGS, parseDeviceSettings, type DeviceSettingsStorage } from "../../domain/settings/device-settings.ts";

const KEY = "rukun-device";

export const deviceSettingsStorage: DeviceSettingsStorage = {
  read: () => {
    try {
      return parseDeviceSettings(JSON.parse(localStorage.getItem(KEY) ?? "null"));
    } catch {
      return DEFAULT_SETTINGS;
    }
  },
  write: (settings) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(settings));
    } catch {
      // The choice still counts until the tab is closed.
    }
  },
};
