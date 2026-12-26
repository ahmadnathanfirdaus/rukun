import { Alignment, Arrangement, Column, Image, Modifier, Row, rememberLocale, type ModifierChain } from "compose-typescript";
import { CircularProgressIndicator, Colors, Text } from "compose-typescript/ui";
import { rememberObjectUrl } from "compose-typescript/files";
import { UploadItem, type UploadLabels } from "compose-typescript/ui/files";
import { PICTURE_FIELD, PICTURE_SHAPE, type PictureKind } from "../../../domain/people/pictures.ts";
import { stringResource as common } from "../../../resources/common/strings.ts";
import { getString, stringResource } from "../../../resources/people/profile-editor/strings.ts";
import { getString as peopleString, stringResource as people } from "../../../resources/people/strings.ts";
import { ActionButton } from "../../shared/buttons.ts";
import { Icons } from "../../shared/icons.ts";
import { Type } from "../../theme/theme.ts";
import { DeviceIcons } from "../device-icons.ts";
import type { EditProfileViewModel } from "../edit-profile-view-model.ts";
import { errorText } from "../form-errors.ts";
import { onIntent } from "../../shared/on-demand.ts";
import type { PictureRequest } from "./picture-dialog.ts";
import { CameraStep, CropStep } from "./picture-steps.ts";
import { rememberPhotoPicker } from "./photo-picker.ts";

/** One of the two pictures: how it looks now, the ways to replace it, and how far a new one is. */
export const PictureField = (vm: EditProfileViewModel, kind: PictureKind, onRequest: (request: PictureRequest) => void) => {
  const picture = vm.pictures.value[kind];
  const preview = rememberObjectUrl(picture?.file ?? null);
  const title = stringResource(kind === "avatar" ? "field_avatar" : "field_cover");
  const picker = rememberPhotoPicker((photo, isAnimated) => {
    if (isAnimated) vm.choosePicture(kind, photo, null);
    else onRequest({ kind, photo });
  });
  const labels = rememberUploadLabels();
  const isPending = picture !== undefined && picture.upload?.status !== "done";
  const problem = picker.hasRefused ? stringResource("picture_rejected") : errorText(vm.errors.value[PICTURE_FIELD[kind]]);

  Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(8) }, () => {
    Row({ modifier: Modifier.fillMaxWidth(), wrap: true, verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.SpaceBetween }, () => {
      Text(title, { as: "h3", style: Type.title });
      Row({ horizontalArrangement: Arrangement.spacedBy(8) }, () => {
        PictureButton(stringResource("picture_take"), DeviceIcons.camera, title, () => onRequest({ kind, photo: null }), preloadCamera);
        PictureButton(stringResource("picture_choose"), Icons.photo, title, picker.open, preloadCropper);
      });
    });
    Row({ modifier: Modifier.fillMaxWidth(), verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(12, Arrangement.Center) }, () => {
      const { width, height } = PICTURE_SHAPE[kind];
      const shape = kind === "avatar" ? Modifier.size(120).borderRadius("50%") : Modifier.fillMaxWidth().height("auto").aspectRatio(width / height).borderRadius(8);
      Image({
        src: preview ?? vm.form.value[PICTURE_FIELD[kind]], contentDescription: "", contentScale: "cover", width, height,
        modifier: shape.background(Colors.surfaceVariant).alpha(isPending ? 0.5 : 1),
      });
      if (picture && !picture.upload) CircularProgressIndicator({ label: stringResource("picture_making") });
    });
    if (picture?.upload) {
      UploadItem({ upload: picture.upload, labels, thumbnail: () => {}, onRemove: () => vm.removePicture(kind) });
    }
    if (problem) Text(problem, { as: "p", style: Type.body, color: Colors.error, modifier: Modifier.attr("role", "alert") });
  });
};

const preloadCamera = onIntent(CameraStep.preload);
const preloadCropper = onIntent(CropStep.preload);
const PictureButton = (label: string, icon: string | string[], title: string, onClick: () => void, ahead: ModifierChain) => {
  ActionButton({ label, icon, onClick, modifier: Modifier.semantics(people("action_for", label, title)).then(ahead) });
};

/** Answers of the server that sending the same picture again would not change. */
const REFUSED = [400, 413, 415, 422];
const statusOf = (error: Error | null): number => (error as { status?: number } | null)?.status ?? 0;

const rememberUploadLabels = (): UploadLabels => {
  const locale = rememberLocale();
  const about = (action: string) => (file: string) => peopleString(locale, "action_for", action, file);
  return {
    waiting: common("upload_waiting"), offline: stringResource("upload_offline"), paused: common("upload_paused"),
    done: stringResource("upload_done"), cancelled: stringResource("upload_cancelled"),
    failed: (error) => getString(locale, REFUSED.includes(statusOf(error)) ? "picture_refused" : "upload_failed"),
    pause: about(common("upload_pause")), resume: about(common("upload_resume")), retry: about(common("retry")),
    cancel: about(common("upload_cancel")), remove: about(stringResource("picture_undo")),
  };
};
