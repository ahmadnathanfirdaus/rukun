import { storedStateOf } from "compose-typescript/storage";
import { DEFAULT_SETTINGS, parseDeviceSettings, type DeviceSettings, type DeviceSettingsStorage } from "../../domain/settings/device-settings.ts";

const settings = storedStateOf<DeviceSettings>("device-settings", DEFAULT_SETTINGS, { schema: parseDeviceSettings, oldKey: "rukun-device" });

export const deviceSettingsStorage: DeviceSettingsStorage = {
  read: () => settings.value,
  write: (next) => { settings.value = next; },
};
