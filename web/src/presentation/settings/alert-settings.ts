import { Alignment, Arrangement, Column, Modifier, Row, key, mutableStateOf, remember, type ToggleableState } from "compose-typescript";
import type { LocalTime } from "compose-typescript/date";
import { Checkbox, Colors, Switch, Text, TriStateCheckbox } from "compose-typescript/ui";
import { TimePickerField } from "compose-typescript/ui/date";
import { ALERT_TOPICS, type AlertTopic, type QuietHours } from "../../domain/notifications/alert-settings.ts";
import { stringResource } from "../../resources/settings/device/strings.ts";
import type { AlertCenter } from "../notifications/alerts/alert-center.ts";
import { DateTexts } from "../shared/date-texts.ts";
import { Hint } from "./hint.ts";
import { Type } from "../theme/theme.ts";

const USUAL_HOURS: QuietHours = { from: "22:00", to: "06:00" };

/** Which news may draw attention while Rukun is open, and when. */
export const AlertSettingsFields = ({ alerts }: { alerts: AlertCenter }) => {
  const { hasSound, mutedTopics, quietHours } = alerts.settings.value;
  const heard = ALERT_TOPICS.length - mutedTopics.length;
  const all: ToggleableState = heard === 0 ? "off" : heard === ALERT_TOPICS.length ? "on" : "indeterminate";
  const setHeard = (topic: AlertTopic, isHeard: boolean) =>
    alerts.change({ mutedTopics: ALERT_TOPICS.filter((each) => (each === topic ? !isHeard : mutedTopics.includes(each))) });

  Column({ modifier: Modifier.fillMaxWidth().widthIn({ max: 420 }), verticalArrangement: Arrangement.spacedBy(12) }, () => {
    Text(stringResource("alerts_intro"), { as: "p", style: Type.body, color: Colors.muted });
    Column({ as: "fieldset", modifier: Modifier.fillMaxWidth().css({ border: "0", padding: "0", margin: "0" }).semantics(stringResource("alerts_topics")) }, () => {
      TriStateCheckbox({ label: stringResource("topic_all"), state: all, onClick: () => alerts.change({ mutedTopics: all === "on" ? ALERT_TOPICS : [] }) });
      Column({ modifier: Modifier.padding({ left: 28 }) }, () => {
        for (const topic of ALERT_TOPICS) {
          key(topic, () => Checkbox({ label: stringResource(`topic_${topic}`), checked: !mutedTopics.includes(topic), onCheckedChange: (isHeard) => setHeard(topic, isHeard) }));
        }
      });
    });
    Switch({ label: stringResource("alerts_sound"), checked: hasSound, onCheckedChange: (on) => alerts.change({ hasSound: on }) });
    Switch({
      label: stringResource("quiet"), checked: quietHours !== null,
      onCheckedChange: (on) => alerts.change({ quietHours: on ? USUAL_HOURS : null }),
    });
    Hint(stringResource("quiet_hint"));
    if (quietHours) DateTexts(() => HourFields(quietHours, (change) => alerts.change({ quietHours: { ...quietHours, ...change } })));
  });
};

const HourFields = (hours: QuietHours, onChange: (change: Partial<QuietHours>) => void) => {
  Row({ wrap: true, modifier: Modifier.fillMaxWidth(), verticalAlignment: Alignment.Top, horizontalArrangement: Arrangement.spacedBy(12) }, () => {
    HourField("from", hours.from, onChange);
    HourField("to", hours.to, onChange);
  });
};

/** What cannot be read as a time stays in the field and changes nothing. */
const HourField = (name: keyof QuietHours, saved: string, onChange: (change: Partial<QuietHours>) => void) => {
  const time = remember(() => mutableStateOf<LocalTime | null>(saved as LocalTime));
  TimePickerField({
    label: stringResource(`quiet_${name}`), value: time.value, required: true, modifier: Modifier.css({ flex: "1 1 150px" }),
    onValueChange: (next) => {
      time.value = next;
      if (next) onChange({ [name]: next });
    },
  });
};
