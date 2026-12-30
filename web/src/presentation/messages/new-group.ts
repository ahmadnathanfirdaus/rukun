import { Arrangement, Column, Form, Modifier, Row, Rules, rememberFormState, rememberRemoteOptions } from "compose-typescript";
import { Button, Colors, Dialog, MultiSelect, Text, TextField } from "compose-typescript/ui";
import type { Page, UserSummary } from "rukun-contract";
import { GROUP_NAME_LIMIT, GROUP_SIZE } from "../../domain/messages/group-chat.ts";
import { stringResource as commonString } from "../../resources/common/strings.ts";
import { stringResource } from "../../resources/messages/new-group/strings.ts";
import { Avatar } from "../shared/avatar.ts";
import { FieldTexts } from "../shared/field-texts.ts";
import { Type } from "../theme/theme.ts";
import type { MessageStore } from "./message-store.ts";

/** Friends whose name has these words. */
export type FindFriends = (query: string, cursor: string | null, signal: AbortSignal) => Promise<Page<UserSummary>>;

export interface NewGroupProps {
  open: boolean;
  onClose: () => void;
  store: MessageStore;
  findFriends: FindFriends;
  onStarted: (conversationId: number) => void;
}
/** Starts a chat with several friends. */
export const NewGroup = ({ open, onClose, ...p }: NewGroupProps) => {
  Dialog({ open, onDismissRequest: onClose, label: stringResource("title"), dismissOnBack: true, modifier: Modifier.padding(20) }, () => FieldTexts(() => NewGroupForm({ onClose, ...p })));
};

const NewGroupForm = ({ onClose, store, findFriends, onStarted }: Omit<NewGroupProps, "open">) => {
  const friends = rememberRemoteOptions<UserSummary>({ load: findFriends });
  const [tooFew, failed] = [stringResource("too_few", GROUP_SIZE.min), commonString("action_failed")];
  const form = rememberFormState<{ people: number[]; name: string }>({
    initial: { people: [], name: "" },
    rules: { people: [Rules.required(tooFew), Rules.length({ min: GROUP_SIZE.min }, tooFew)] },
    onSubmit: async ({ people, name }) => {
      try {
        const { id } = await store.startGroup(people, name.trim());
        onStarted(id);
        return undefined;
      } catch {
        return { errors: { "": failed } };
      }
    },
  });
  Form({ state: form, label: stringResource("title"), modifier: Modifier.fillMaxWidth() }, () => Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(16) }, () => {
    Text(stringResource("title"), { as: "h2", style: Type.section });
    MultiSelect({
      label: stringResource("people"), required: true, maxChosen: GROUP_SIZE.max, placeholder: stringResource("people_none"), ...friends,
      optionId: (friend) => friend.id, optionLabel: (friend) => friend.name, optionIcon: (friend) => () => Avatar(friend, { size: 28 }), ...form.field("people"),
    });
    TextField({ label: stringResource("name"), supportingText: stringResource("name_hint"), maxLength: GROUP_NAME_LIMIT, autocomplete: "off", ...form.field("name") });
    if (form.error) Text(form.error, { as: "p", style: Type.body, color: Colors.error, modifier: Modifier.attr("role", "alert") });
    Row({ modifier: Modifier.fillMaxWidth(), horizontalArrangement: Arrangement.spacedBy(8, Arrangement.End) }, () => {
      Button({ variant: "text", onClick: onClose }, () => Text(commonString("cancel")));
      Button({ type: "submit", loading: form.isSubmitting, loadingLabel: commonString("loading") }, () => Text(stringResource("start")));
    });
  }));
};
