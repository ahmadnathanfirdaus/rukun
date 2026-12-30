import { Column, Modifier, Arrangement, mutableStateOf, remember } from "compose-typescript";
import { Colors, FullScreenDialog, Text } from "compose-typescript/ui";
import type { CropOptions } from "compose-typescript/image";
import type { PictureKind } from "../../../domain/people/pictures.ts";
import { stringResource } from "../../../resources/people/profile-editor/strings.ts";
import { Type } from "../../theme/theme.ts";
import { DialogHeader } from "../dialog-header.ts";
import { rememberPhotoPicker } from "./photo-picker.ts";
import { CameraStep, CropStep } from "./picture-steps.ts";

export interface PictureRequest {
  kind: PictureKind;
  /** Without a photo the camera comes first. */
  photo: File | null;
}
export interface PictureDialogProps {
  request: PictureRequest | null;
  onClose: () => void;
  /** Moving pictures come without a crop. */
  onUse: (kind: PictureKind, photo: File, crop: CropOptions | null) => void;
}

/** From the camera or a file to the part that is used, in one dialog. */
export const PictureDialog = ({ request, onClose, onUse }: PictureDialogProps) => {
  const title = stringResource(request?.kind === "cover" ? "field_cover" : "field_avatar");
  FullScreenDialog({
    open: request !== null, onDismissRequest: onClose, label: title, onlyOnPhones: true, dismissOnClickOutside: false, dismissOnBack: true,
  }, () => {
    if (request) PictureSteps(title, request, onClose, onUse);
  });
};

const PictureSteps = (title: string, request: PictureRequest, onClose: () => void, onUse: PictureDialogProps["onUse"]) => {
  const { kind } = request;
  const photo = remember(request, () => mutableStateOf(request.photo));
  const picker = rememberPhotoPicker((chosen, isAnimated) => {
    if (isAnimated) onUse(kind, chosen, null);
    else photo.value = chosen;
  });
  DialogHeader({ title, onClose });
  Column({ modifier: Modifier.fillMaxWidth().padding(16), verticalArrangement: Arrangement.spacedBy(12) }, () => {
    if (picker.hasRefused) Text(stringResource("picture_rejected"), { as: "p", style: Type.body, color: Colors.error, modifier: Modifier.attr("role", "alert") });
    const chosen = photo.value;
    if (chosen) CropStep({ kind, photo: chosen, onChooseFile: picker.open, onUse: (crop) => onUse(kind, chosen, crop) });
    else CameraStep({ kind, onPhoto: (taken) => { photo.value = taken; }, onChooseFile: picker.open });
  });
};
