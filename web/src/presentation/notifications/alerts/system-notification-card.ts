import { Alignment, Arrangement, Box, Column, Icon, Modifier, Row, mutableStateOf, remember } from "compose-typescript";
import { Colors, Switch, Text } from "compose-typescript/ui";
import { rememberPermissionState } from "compose-typescript/permissions";
import { stringResource } from "../../../resources/notifications/strings.ts";
import { ActionButton } from "../../shared/buttons.ts";
import { Icons } from "../../shared/icons.ts";
import { rememberMe } from "../../shell/locals.ts";
import { Tones, Type } from "../../theme/theme.ts";
import type { AlertCenter, PushLink } from "./alert-center.ts";

export interface SystemNotificationCardProps {
  alerts: AlertCenter;
  /** "menu" only shows the invitation, until it is answered. "page" always tells how things stand. */
  place: "menu" | "page";
}
/** Explains notifications of the system. The browser only asks after a click on the button. */
export const SystemNotificationCard = ({ alerts, place }: SystemNotificationCardProps) => {
  const permission = rememberPermissionState("notifications");
  const push = alerts.push.value;
  const settings = alerts.settings.value;
  if (!permission.isReady) return;
  if (permission.status === "prompt") {
    if (place === "page" || !settings.isIntroDismissed) Invitation({ canDismiss: place === "menu", alerts, push, ask: permission.request });
    return;
  }
  if (place === "menu") return;
  if (permission.isGranted) SystemSwitch({ alerts, push });
  else if (permission.status === "denied") Note(stringResource("alerts_denied"));
  // On an iPhone the card for installing explains how to get them.
  else Note(stringResource(push?.unsupportedReason?.kind === "needs-install" ? "alerts_needs_install" : "alerts_unsupported"));
};

const Note = (text: string) => {
  Text(text, { as: "p", style: Type.small, color: Colors.muted, modifier: Modifier.padding({ horizontal: 8 }) });
};

/** One switch for both ways: by the page while it is open, and by push messages while it is not. */
const SystemSwitch = ({ alerts, push }: { alerts: AlertCenter; push: PushLink | null }) => {
  const me = rememberMe();
  const { hasSystemNotifications } = alerts.settings.value;
  const hasPush = push?.isSupported ?? false;
  const isOn = hasSystemNotifications && (!hasPush || push!.isSubscribed);
  const change = async (on: boolean) => {
    // First, so that turning it off counts right away, whatever the server says.
    alerts.change({ hasSystemNotifications: on, pushUserId: on ? me.id : null });
    if (hasPush) await (on ? push!.subscribe() : push!.unsubscribe());
  };
  Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(4) }, () => {
    Switch({
      label: stringResource("alerts_switch"), checked: isOn, enabled: !push?.isBusy, modifier: Modifier.padding({ horizontal: 8 }),
      onCheckedChange: (on) => void change(on),
    });
    if (push?.isReady && push.error && hasSystemNotifications) Note(stringResource("alerts_push_failed"));
    else if (isOn && push?.isReady) Note(stringResource(hasPush ? "alerts_push_on" : "alerts_page_only"));
  });
};

interface InvitationProps {
  alerts: AlertCenter;
  push: PushLink | null;
  canDismiss: boolean;
  ask: () => Promise<unknown>;
}
const Invitation = ({ alerts, push, canDismiss, ask }: InvitationProps) => {
  const me = rememberMe();
  const isAsking = remember(() => mutableStateOf(false));
  const enable = async () => {
    isAsking.value = true;
    try {
      // Subscribing asks for the permission as well.
      if (push?.isSupported) await push.subscribe();
      else await ask();
      alerts.change({ hasSystemNotifications: true, pushUserId: me.id });
    } finally {
      isAsking.value = false;
    }
  };
  Row({
    as: "section", modifier: Modifier.fillMaxWidth().padding(12).borderRadius(8).background(Tones.primarySoft).semantics(stringResource("alerts_title")),
    horizontalArrangement: Arrangement.spacedBy(12), verticalAlignment: Alignment.Top,
  }, () => {
    Box({ contentAlignment: Alignment.Center, modifier: Modifier.size(36).borderRadius("50%").background(Colors.primary).color(Colors.onPrimary).css({ "flex-shrink": "0" }) },
      () => Icon(Icons.bell, { size: 20 }));
    Column({ modifier: Modifier.weight(1), verticalArrangement: Arrangement.spacedBy(8) }, () => {
      Text(stringResource("alerts_title"), { as: "p", style: Type.strong });
      Text(stringResource(push?.isSupported ? "alerts_reason_push" : "alerts_reason"), { as: "p", style: Type.small });
      Row({ wrap: true, horizontalArrangement: Arrangement.spacedBy(8) }, () => {
        ActionButton({ label: stringResource("alerts_enable"), tone: "primary", loading: isAsking.value, onClick: () => void enable() });
        if (canDismiss) ActionButton({ label: stringResource("alerts_later"), onClick: () => alerts.change({ isIntroDismissed: true }) });
      });
    });
  });
};
