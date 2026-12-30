import { Alignment, Arrangement, Column, Form, Modifier, Row, mutableStateOf, remember, type Content, type FormState } from "compose-typescript";
import { AlertDialog, Button, Colors, FullScreenDialog, Text } from "compose-typescript/ui";
import { stringResource as commonString } from "../../resources/common/strings.ts";
import { stringResource } from "../../resources/communities/strings.ts";
import { RoundButton } from "../shared/buttons.ts";
import { Icons } from "../shared/icons.ts";
import { Type } from "../theme/theme.ts";

export interface FormDialogProps {
  open: boolean;
  title: string;
  submitLabel: string;
  form: FormState<any, any>;
  onDismiss: () => void;
}
/** Form in a dialog, with its title and buttons. Fills the screen on phones. Closing it with changes asks first. */
export const FormDialog = ({ open, title, submitLabel, form, onDismiss }: FormDialogProps, fields: Content) => {
  const discarding = remember(() => mutableStateOf(false));
  const close = () => {
    if (form.isSubmitting) return;
    if (form.isChanged) discarding.value = true;
    else onDismiss();
  };
  FullScreenDialog({ open, onDismissRequest: close, label: title, onlyOnPhones: true, dismissOnBack: true, modifier: Modifier.padding(16) }, () => {
    Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(16) }, () => {
      Row({ modifier: Modifier.fillMaxWidth(), horizontalArrangement: Arrangement.SpaceBetween, verticalAlignment: Alignment.CenterVertically }, () => {
        Text(title, { as: "h2", style: Type.section });
        RoundButton({ label: commonString("close"), icon: Icons.close, onClick: close, size: 36 });
      });
      Form({ state: form, label: title, modifier: Modifier.fillMaxWidth() }, () => {
        Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(16) }, () => {
          fields();
          FormProblem(form);
          Button({ type: "submit", loading: form.isSubmitting, loadingLabel: stringResource("saving"), modifier: Modifier.fillMaxWidth() }, () => Text(submitLabel));
        });
      });
    });
  });
  DiscardQuestion(discarding.value, () => { discarding.value = false; }, () => {
    discarding.value = false;
    onDismiss();
  });
};

/** What is wrong with the whole form, such as a server that does not answer. */
export const FormProblem = (form: FormState<any, any>) => {
  const { error } = form;
  if (error) Text(error, { as: "p", style: Type.body, color: Colors.error, modifier: Modifier.attr("role", "alert") });
};

export const DiscardQuestion = (open: boolean, onKeep: () => void, onDiscard: () => void) => {
  AlertDialog({
    open, destructive: true, title: stringResource("discard_title"), text: stringResource("discard_body"),
    confirmLabel: stringResource("discard_confirm"), dismissLabel: stringResource("discard_keep"), onDismissRequest: onKeep, onConfirm: onDiscard,
  });
};
