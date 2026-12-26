import { Icon, Modifier, type ModifierChain } from "compose-typescript";
import { Button, Colors, IconButton, Text } from "compose-typescript/ui";

const compact = Modifier.heightIn({ min: 36 }).padding({ horizontal: 12, vertical: 6 }).borderRadius(6).css({ "font-size": "0.9375rem", "white-space": "nowrap" });
const neutral = Modifier.background(Colors.secondaryContainer).color(Colors.onSecondaryContainer);

export interface ActionButtonProps {
  label: string;
  onClick: () => void;
  icon?: string | string[];
  /** "primary" for the main action, "soft" for the same action in a quieter place, "neutral" for the rest. */
  tone?: "primary" | "soft" | "neutral";
  enabled?: boolean;
  /** Shows that the action is running, and ignores more clicks. */
  loading?: boolean;
  modifier?: ModifierChain;
}
export const ActionButton = ({ icon, tone = "neutral", ...p }: ActionButtonProps) => {
  Button({
    onClick: p.onClick, enabled: p.enabled, loading: p.loading, size: "small", variant: tone === "primary" ? "filled" : "tonal",
    leadingIcon: icon ? () => Icon(icon, { size: 18 }) : undefined,
    modifier: (tone === "neutral" ? compact.then(neutral) : compact).then(p.modifier),
  }, () => Text(p.label));
};

/** Round gray button with only an icon, like the ones in the header. */
export const RoundButton = (p: { label: string; icon: string | string[]; onClick: () => void; size?: number; active?: boolean; modifier?: ModifierChain }) => {
  const size = p.size ?? 40;
  const round = Modifier.borderRadius("50%");
  IconButton({ contentDescription: p.label, onClick: p.onClick, size, variant: "tonal", modifier: (p.active ? round : round.then(neutral)).then(p.modifier) }, () => {
    Icon(p.icon, { size: Math.round(size / 2) });
  });
};
