import { Icon, Modifier, key } from "compose-typescript";
import { MultiChoiceSegmentedButtonRow, SegmentedButton, Text } from "compose-typescript/ui";
import type { EventResponse, EventSummary } from "rukun-contract";
import { stringResource } from "../../../resources/communities/events/strings.ts";
import { Icons } from "../../shared/icons.ts";
import { Type } from "../../theme/theme.ts";

const ANSWERS = [
  { value: "going", label: "event_going", icon: Icons.calendar },
  { value: "interested", label: "event_interested", icon: Icons.heart },
] as const;

/** Going or interested. They are switches instead of radio buttons, because pressing the chosen one again takes the answer back. */
export const ResponseButtons = (event: EventSummary, onRespond: (response: EventResponse) => void) => {
  const mine = event.myResponse;
  MultiChoiceSegmentedButtonRow({ label: stringResource("event_answer"), modifier: Modifier.fillMaxWidth().borderRadius(8) }, () => {
    for (const { value, label, icon } of ANSWERS) {
      key(value, () => SegmentedButton({
        selected: mine === value, onClick: () => onRespond(mine === value ? null : value),
        icon: () => Icon(mine === value ? Icons.check : icon, { size: 18 }),
      }, () => Text(stringResource(label), { style: Type.strong })));
    }
  });
};
