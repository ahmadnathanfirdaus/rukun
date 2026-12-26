import { DisposableEffect, Element, Modifier, key, remember, type UiState } from "compose-typescript";
import { Colors, Text } from "compose-typescript/ui";
import type { UserSummary } from "rukun-contract";
import { stringResource } from "../../resources/messages/strings.ts";
import { KeepInSync } from "../notifications/live-store.ts";
import { whenNear } from "../notifications/when-near.ts";
import { Avatar } from "../shared/avatar.ts";
import { ErrorNotice, RowSkeletons } from "../shared/states.ts";
import { Tones, Type } from "../theme/theme.ts";
import type { ChatDockState } from "./chat-dock-state.ts";
import type { MessageStore } from "./message-store.ts";

export const Contacts = ({ store, dock }: { store: MessageStore; dock: ChatDockState }) => {
  KeepInSync(store);
  DisposableEffect(store, () => store.openContacts());
  Element("section", { modifier: Modifier.fillMaxWidth(), attrs: { "aria-label": stringResource("contacts") } }, () => {
    Text(stringResource("contacts"), { as: "h2", style: Type.title, color: Colors.muted, modifier: Modifier.css({ display: "block" }).padding(8) });
    ContactRows({ state: store.contacts.value, store, dock });
  });
};

const ContactRows = ({ state, store, dock }: { state: UiState<UserSummary[]> | null; store: MessageStore; dock: ChatDockState }) => {
  if (!state || state.status === "loading") return Element("div", { modifier: Modifier.padding(8) }, () => RowSkeletons(5));
  if (state.status === "error") return ErrorNotice(() => store.loadContacts());
  if (!state.data.length) return Text(stringResource("contacts_empty"), { as: "p", style: Type.body, color: Colors.muted, modifier: Modifier.padding(8) });
  Element("ul", { modifier: Modifier.fillMaxWidth() }, () => {
    for (const person of state.data) key(person.id, () => ContactRow({ person, dock }));
  });
};

const look = Modifier.fillMaxWidth().padding(8).borderRadius(8).background("transparent").hover((m) => m.background(Tones.hover))
  .css({ display: "flex", "align-items": "center", gap: "12px", border: "0", cursor: "pointer", "text-align": "start" })
  .focus((m) => m.css({ "outline-offset": "-2px" }));
const ContactRow = ({ person, dock }: { person: UserSummary; dock: ChatDockState }) => {
  const near = remember(dock, () => look.then(whenNear(dock.prepare)));
  Element("li", {}, () => {
    Element("button", {
      modifier: near,
      attrs: { type: "button", "aria-label": person.isOnline ? stringResource("contact_online", person.name) : person.name },
      on: { click: () => void dock.openWith(person.id) },
    }, () => {
      Avatar(person, { size: 36, showOnline: true });
      Text(person.name, { style: Type.strong, maxLines: 1 });
    });
  });
};
