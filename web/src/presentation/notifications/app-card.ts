import { Arrangement, Column, Modifier, Row, type Content } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import { rememberAppUpdate, rememberInstallPrompt, type InstallGuide } from "compose-typescript/pwa";
import { stringResource } from "../../resources/notifications/strings.ts";
import { ActionButton } from "../shared/buttons.ts";
import { Type } from "../theme/theme.ts";

const STEPS = { ios: "install_ios", "ios-open-safari": "install_open_safari", "mac-safari": "install_mac" } as const satisfies Record<InstallGuide, string>;

/** Rukun as an app: a new version that is ready, and how to install it. Nothing where neither is possible. */
export const AppCard = () => {
  const update = rememberAppUpdate();
  const { canInstall, guide, install } = rememberInstallPrompt();
  if (update.isReady) {
    Line(stringResource("update_ready"), null, () =>
      ActionButton({ label: stringResource("update_apply"), tone: "soft", loading: update.isApplying, onClick: () => void update.apply() }));
  }
  if (canInstall) {
    Line(stringResource("install_title"), stringResource("install_reason"), () =>
      ActionButton({ label: stringResource("install"), tone: "soft", onClick: () => void install() }));
  } else if (guide) Line(stringResource("install_title"), stringResource(STEPS[guide]));
};

const Line = (title: string, explanation: string | null, action?: Content) => {
  Row({ modifier: Modifier.fillMaxWidth().padding({ horizontal: 8 }), wrap: true, horizontalArrangement: Arrangement.spacedBy(12), verticalAlignment: "center" }, () => {
    Column({ modifier: Modifier.weight(1).css({ "min-width": "200px" }), verticalArrangement: Arrangement.spacedBy(2) }, () => {
      Text(title, { as: "p", style: Type.strong });
      if (explanation) Text(explanation, { as: "p", style: Type.small, color: Colors.muted });
    });
    action?.();
  });
};
