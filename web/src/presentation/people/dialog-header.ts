import { Alignment, Arrangement, Column, Modifier, Row, type Content } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import { stringResource as common } from "../../resources/common/strings.ts";
import { RoundButton } from "../shared/buttons.ts";
import { Icons } from "../shared/icons.ts";
import { Type } from "../theme/theme.ts";

export interface DialogHeaderProps {
  title: string;
  onClose: () => void;
  /** The main action, at the end. */
  action?: Content;
  /** Why that action did not work. */
  problem?: string | null;
}
/** Stays at the top of a long dialog, also as the way out on phones, where there is no outside to press. */
export const DialogHeader = (p: DialogHeaderProps) => {
  Column({
    modifier: Modifier.fillMaxWidth().position("sticky", { top: 0 }).zIndex(2).background(Colors.surface).padding({ horizontal: 12, vertical: 10 })
      .css({ "border-bottom": `1px solid ${Colors.outline}` }),
    verticalArrangement: Arrangement.spacedBy(8),
  }, () => {
    Row({ modifier: Modifier.fillMaxWidth(), verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(12) }, () => {
      RoundButton({ label: common("close"), icon: Icons.close, onClick: p.onClose });
      Text(p.title, { as: "h2", style: Type.section, modifier: Modifier.weight(1) });
      p.action?.();
    });
    if (p.problem) Text(p.problem, { as: "p", style: Type.body, color: Colors.error, modifier: Modifier.attr("role", "alert") });
  });
};
