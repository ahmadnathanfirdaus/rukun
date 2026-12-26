import { Box, Icon, Modifier } from "compose-typescript";
import { Button, Colors, Text } from "compose-typescript/ui";
import { stringResource } from "../../resources/messages/strings.ts";
import { RoundButton } from "../shared/buttons.ts";
import { Icons } from "../shared/icons.ts";
import { Tones } from "../theme/theme.ts";

const floating = Modifier.css({ "pointer-events": "auto" }).shadow(Tones.popup);

/** For whoever reads further up: back to the latest message, and how many came in since. */
export const ToNewestButton = ({ unread, onClick }: { unread: number; onClick: () => void }) => {
  Box({ modifier: Modifier.position("absolute", { bottom: 10, left: 0, right: 0 }).zIndex(2).css({ display: "flex", "justify-content": "center", "pointer-events": "none" }).attr("data-k-motion", "enter") }, () => {
    if (!unread) return RoundButton({ label: stringResource("to_newest"), icon: Icons.chevronDown, size: 36, onClick, modifier: floating.background(Colors.surface) });
    Button({
      onClick, size: "small", leadingIcon: () => Icon(Icons.chevronDown, { size: 18 }), modifier: floating.borderRadius(18).heightIn({ min: 36 }).css({ "font-size": "0.875rem" }),
    }, () => Text(unread === 1 ? stringResource("new_message") : stringResource("new_messages", unread)));
  });
};
