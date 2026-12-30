import { Column, Arrangement, Modifier, mutableStateOf, remember } from "compose-typescript";
import { Colors, Slider, Switch, Text } from "compose-typescript/ui";
import { TEXT_PERCENT } from "../../domain/settings/device-settings.ts";
import { stringResource } from "../../resources/settings/device/strings.ts";
import type { DeviceSettingsStore } from "../shell/device-settings.ts";
import { Type } from "../theme/theme.ts";
import { Hint } from "./hint.ts";

/** How large text is, and single keys. Both count for this device only. */
export const ReadingSettings = ({ settings }: { settings: DeviceSettingsStore }) => {
  const { textPercent, hasShortcuts } = settings.current.value;
  // The page only changes once the slider is let go. Otherwise it would move away from under the finger.
  const shown = remember(textPercent, () => mutableStateOf(textPercent));
  Column({ modifier: Modifier.fillMaxWidth().widthIn({ max: 420 }), verticalArrangement: Arrangement.spacedBy(12) }, () => {
    Slider({
      label: stringResource("text_size"), value: shown.value, ...TEXT_PERCENT, valueText: () => `${shown.value}%`,
      onValueChange: (value) => { shown.value = value; }, onValueChangeFinished: (value) => settings.change({ textPercent: value }),
    });
    Text(stringResource("text_sample"), { as: "p", style: Type.body, color: Colors.muted, modifier: Modifier.css({ "font-size": `calc(${Type.body.fontSize} * ${shown.value / textPercent})` }) });
    Switch({ label: stringResource("shortcuts"), checked: hasShortcuts, onCheckedChange: (on) => settings.change({ hasShortcuts: on }) });
    Hint(stringResource("shortcuts_hint"));
  });
};
