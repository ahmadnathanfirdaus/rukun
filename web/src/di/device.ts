import { deviceSettingsStorage } from "../data/settings/device-settings-storage.ts";
import { DeviceSettingsStore } from "../presentation/shell/device-settings.ts";

export const deviceSettings = new DeviceSettingsStore(deviceSettingsStorage);
