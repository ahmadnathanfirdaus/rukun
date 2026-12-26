import { Alignment, Arrangement, Column, Icon, Link, Modifier, Row, key, mutableStateOf, remember } from "compose-typescript";
import { BulletList, Colors, ListItem, Text } from "compose-typescript/ui";
import { rememberPermissionState, type PermissionState } from "compose-typescript/permissions";
import { stringResource } from "../../resources/people/settings/strings.ts";
import { ActionButton } from "../shared/buttons.ts";
import { Card } from "../shared/card.ts";
import { CenterColumn } from "../shared/columns.ts";
import { Icons } from "../shared/icons.ts";
import { Type } from "../theme/theme.ts";
import { DeviceIcons } from "./device-icons.ts";

const PERMISSIONS = [
  { name: "camera", icon: DeviceIcons.camera },
  { name: "microphone", icon: DeviceIcons.microphone },
  { name: "geolocation", icon: Icons.pin },
  { name: "notifications", icon: Icons.bell },
] as const;
type Permission = (typeof PERMISSIONS)[number];

/** What the browser lets Rukun use, and what for. */
export const PermissionsScreen = () => {
  CenterColumn(() => {
    Row({ modifier: Modifier.fillMaxWidth(), verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(8) }, () => {
      Link({
        href: "/settings", contentDescription: stringResource("permissions_back"),
        modifier: Modifier.color("inherit").size(44).borderRadius("50%").css({ display: "grid", "place-items": "center", "flex-shrink": "0" })
          .hover((m) => m.background(Colors.surfaceVariant)),
      }, () => Icon(Icons.back, { size: 22 }));
      Text(stringResource("permissions_title"), { as: "h1", style: Type.page });
    });
    Text(stringResource("permissions_intro"), { as: "p", style: Type.body, color: Colors.muted });
    Card(() => {
      BulletList({ marker: "none", gap: 4, modifier: Modifier.fillMaxWidth() }, () => {
        for (const permission of PERMISSIONS) key(permission.name, () => PermissionItem(permission));
      });
    }, Modifier.padding({ horizontal: 0, vertical: 8 }));
  }, 680);
};

const PermissionItem = ({ name, icon }: Permission) => {
  const state = rememberPermissionState(name);
  const asking = remember(() => mutableStateOf(false));
  const ask = async () => {
    asking.value = true;
    try {
      await state.request();
    } finally {
      asking.value = false;
    }
  };
  const title = stringResource(`permission_${name}`);

  ListItem({
    leading: () => Icon(icon, { size: 24, modifier: Modifier.color(Colors.muted).css({ "align-self": "flex-start", "margin-top": "2px" }) }),
    supporting: () => Column({ as: "span", modifier: Modifier.fillMaxWidth().padding({ top: 2 }), verticalArrangement: Arrangement.spacedBy(6) }, () => {
      Text(stringResource(`permission_${name}_use`), { style: Type.body, color: Colors.muted });
      const { text, color } = rememberStatus(name, state);
      // Always there, so screen readers notice when the answer comes in.
      Text(text, { style: Type.strong, color, modifier: Modifier.attr("role", "status") });
      const advice = rememberAdvice(name, state);
      if (advice) Text(advice, { style: Type.small, color: Colors.muted });
      if (state.isReady && state.status === "prompt") {
        ActionButton({
          label: stringResource("permission_ask"), tone: "soft", loading: asking.value, onClick: () => void ask(),
          modifier: Modifier.css({ "align-self": "flex-start" }).semantics(stringResource("action_for", stringResource("permission_ask"), title)),
        });
      }
    }),
  }, () => Text(title, { style: Type.title }));
};

const rememberStatus = (name: Permission["name"], state: PermissionState): { text: string; color: string } => {
  if (!state.isReady) return { text: "", color: Colors.muted };
  if (state.status === "granted") return { text: stringResource("permission_granted"), color: Colors.success };
  if (state.status === "denied") return { text: stringResource("permission_denied"), color: Colors.error };
  if (state.status === "unsupported") return { text: stringResource(name === "notifications" ? "permission_unavailable" : "permission_unsupported"), color: Colors.muted };
  return { text: stringResource("permission_prompt"), color: Colors.muted };
};

/** What the person can do about it. */
const rememberAdvice = (name: Permission["name"], state: PermissionState): string | null => {
  if (state.isPermanentlyDenied) return stringResource("permission_denied_help");
  if (state.unsupportedReason?.kind === "insecure") return stringResource("permission_insecure");
  if (state.status === "unsupported") return stringResource(name === "notifications" ? "permission_notifications_help" : "permission_unsupported_help");
  if (state.error?.kind === "not-found") return stringResource("permission_missing_device");
  if (state.error) return stringResource("permission_failed");
  return state.shouldShowRationale ? stringResource("permission_again") : null;
};
