import { Alignment, Arrangement, Modifier, Row, type MutableState } from "compose-typescript";
import { Text } from "compose-typescript/ui";
import { stringResource } from "../../resources/messages/strings.ts";
import type { AlertCenter } from "../notifications/alerts/alert-center.ts";
import { PopupFooter } from "../notifications/header-popup.ts";
import { KeepInSync } from "../notifications/live-store.ts";
import { RoundButton } from "../shared/buttons.ts";
import { Type } from "../theme/theme.ts";
import type { ChatDockState } from "./chat-dock-state.ts";
import { ConversationList } from "./conversation-list.ts";
import { ChatIcons } from "./icons.ts";
import type { MessageStore } from "./message-store.ts";

export interface MessagesPanelProps {
  store: MessageStore;
  dock: ChatDockState;
  alerts: AlertCenter;
  popup: MutableState<boolean>;
}
/** What the header button opens. */
export const MessagesPanel = ({ store, dock, alerts, popup }: MessagesPanelProps) => {
  KeepInSync(store);
  Row({
    modifier: Modifier.fillMaxWidth().padding({ horizontal: 8, vertical: 4 }), verticalAlignment: Alignment.CenterVertically,
    horizontalArrangement: Arrangement.SpaceBetween,
  }, () => {
    Text(stringResource("title"), { as: "h2", style: Type.page });
    SoundButton(alerts);
  });
  ConversationList({ store, opener: dock });
  PopupFooter({ href: "/messages", label: stringResource("see_all"), popup });
};

const SoundButton = (alerts: AlertCenter) => {
  const { hasSound } = alerts.settings.value;
  RoundButton({
    size: 36, label: stringResource("sound"), icon: hasSound ? ChatIcons.soundOn : ChatIcons.soundOff,
    onClick: () => alerts.change({ hasSound: !hasSound }), modifier: Modifier.attr("aria-pressed", String(hasSound)),
  });
};
