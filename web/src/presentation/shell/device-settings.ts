import { mutableStateOf, type State } from "compose-typescript";
import type { DeviceSettings, DeviceSettingsStorage } from "../../domain/settings/device-settings.ts";

/** Lives as long as the tab. */
export class DeviceSettingsStore {
  private readonly chosen;

  constructor(private readonly storage: DeviceSettingsStorage) {
    this.chosen = mutableStateOf(storage.read());
  }

  get current(): State<DeviceSettings> { return this.chosen; }
  change(change: Partial<DeviceSettings>): void {
    this.chosen.value = { ...this.chosen.value, ...change };
    this.storage.write(this.chosen.value);
  }
}
