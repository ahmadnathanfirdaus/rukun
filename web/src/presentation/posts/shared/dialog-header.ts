import { Alignment, Modifier, Row, Text } from "compose-typescript";
import { stringResource } from "../../../resources/common/strings.ts";
import { RoundButton } from "../../shared/buttons.ts";
import { Icons } from "../../shared/icons.ts";
import { Type } from "../../theme/theme.ts";

export const DialogHeader = (title: string, onClose: () => void) => {
  Row({ modifier: Modifier.fillMaxWidth().css({ gap: "12px" }), verticalAlignment: Alignment.CenterVertically }, () => {
    Text(title, { as: "h2", style: Type.section, modifier: Modifier.weight(1) });
    RoundButton({ label: stringResource("close"), icon: Icons.close, size: 36, onClick: onClose });
  });
};
