import { Alignment, Arrangement, Column, Modifier } from "compose-typescript";
import { Text } from "compose-typescript/ui";
import { stringResource } from "../../resources/common/strings.ts";
import { ActionButton } from "../shared/buttons.ts";
import { Type } from "../theme/theme.ts";

/** Takes the place of a part whose code could not be downloaded. */
export const PartFailed = (_error: unknown, retry: () => void) => {
  Column({ modifier: Modifier.fillMaxWidth().padding(24).attr("role", "alert"), horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(10) }, () => {
    Text(stringResource("load_failed"), { as: "p", style: Type.body });
    ActionButton({ label: stringResource("retry"), onClick: retry });
  });
};
