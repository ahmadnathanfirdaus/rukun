import { Alignment, Arrangement, Column, Form, Modifier, Row, mutableStateOf, remember, type Content } from "compose-typescript";
import { AlertDialog, Button, FullScreenDialog, Text } from "compose-typescript/ui";
import { stringResource as commonString } from "../../resources/common/strings.ts";
import { stringResource } from "../../resources/communities/strings.ts";
import { RoundButton } from "../shared/buttons.ts";
import { Icons } from "../shared/icons.ts";
import { Type } from "../theme/theme.ts";

export interface FormDialogProps {
  open: boolean;
  title: string;
  submitLabel: string;
  saving: boolean;
  /** Something was filled in, so closing asks first. */
  isChanged: boolean;
  onSubmit: () => void;
  onDismiss: () => void;
}
/** Form in a dialog, with its title and buttons. Fills the screen on phones. */
export const FormDialog = (p: FormDialogProps, fields: Content) => {
  const discarding = remember(() => mutableStateOf(false));
  const close = () => {
    if (p.saving) return;
    if (p.isChanged) discarding.value = true;
    else p.onDismiss();
  };
  FullScreenDialog({ open: p.open, onDismissRequest: close, label: p.title, onlyOnPhones: true, closeOnBack: true, modifier: Modifier.padding(16) }, () => {
    Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(16) }, () => {
      Row({ modifier: Modifier.fillMaxWidth(), horizontalArrangement: Arrangement.SpaceBetween, verticalAlignment: Alignment.CenterVertically }, () => {
        Text(p.title, { as: "h2", style: Type.section });
        RoundButton({ label: commonString("close"), icon: Icons.close, onClick: close, size: 36 });
      });
      Form({ onSubmit: p.onSubmit, label: p.title, modifier: Modifier.fillMaxWidth() }, () => {
        Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(16) }, () => {
          fields();
          SubmitButton({ label: p.submitLabel, saving: p.saving });
        });
      });
    });
  });
  AlertDialog({
    open: discarding.value, destructive: true,
    title: stringResource("discard_title"), text: stringResource("discard_body"),
    confirmLabel: stringResource("discard_confirm"), dismissLabel: stringResource("discard_keep"),
    onDismissRequest: () => { discarding.value = false; },
    onConfirm: () => {
      discarding.value = false;
      p.onDismiss();
    },
  });
};

/** Sends the surrounding form, also with the Enter key. */
export const SubmitButton = (p: { label: string; saving: boolean; enabled?: boolean }) => {
  Button({ type: "submit", enabled: p.enabled !== false, loading: p.saving, loadingLabel: stringResource("saving"), modifier: Modifier.fillMaxWidth() }, () =>
    Text(p.label));
};
