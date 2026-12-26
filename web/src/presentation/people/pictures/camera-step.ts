import {
  Alignment, Arrangement, Box, Column, Icon, LaunchedEffect, Modifier, Row, mutableStateOf, remember,
} from "compose-typescript";
import { Button, Colors, Text, PermissionGate } from "compose-typescript/ui";
import { CameraPreview, rememberCamera } from "compose-typescript/device";
import { rememberPermissionState, type DeviceErrorKind } from "compose-typescript/permissions";
import type { PictureKind } from "../../../domain/people/pictures.ts";
import { stringResource } from "../../../resources/people/profile-editor/strings.ts";
import { ActionButton, RoundButton } from "../../shared/buttons.ts";
import { Icons } from "../../shared/icons.ts";
import { Type } from "../../theme/theme.ts";
import { DeviceIcons } from "../device-icons.ts";

export interface CameraStepProps {
  kind: PictureKind;
  onPhoto: (photo: File) => void;
  onChooseFile: () => void;
}

/** Takes a photo, after explaining why the camera is needed. Choosing a file stays possible all the time. */
export const CameraStep = (p: CameraStepProps) => {
  const permission = rememberPermissionState("camera");
  PermissionGate({
    state: permission, icon: () => Icon(DeviceIcons.camera, { size: 48, strokeWidth: 1.25, modifier: Modifier.color(Colors.muted) }),
    title: stringResource("camera_title"), reason: stringResource("camera_reason"), askLabel: stringResource("camera_allow"),
    deniedText: stringResource("camera_denied"),
    unsupportedText: stringResource(permission.unsupportedReason?.kind === "insecure" ? "camera_insecure" : "camera_unsupported"),
    failedText: (error) => cameraProblem(error.kind),
    alternative: () => ActionButton({ label: stringResource("picture_choose"), icon: Icons.photo, onClick: p.onChooseFile }),
  }, () => Viewfinder(p));
};

/** Allowed, but there is no camera, or another app has it. */
const cameraProblem = (kind: DeviceErrorKind): string =>
  stringResource(kind === "not-found" ? "camera_missing" : kind === "in-use" ? "camera_busy" : "camera_failed");
const CameraProblem = (kind: DeviceErrorKind) => {
  Text(cameraProblem(kind), { as: "p", style: Type.body, color: Colors.error, modifier: Modifier.attr("role", "alert") });
};

const Viewfinder = (p: CameraStepProps) => {
  const camera = rememberCamera({ facing: p.kind === "avatar" ? "front" : "back" });
  const taking = remember(() => mutableStateOf(false));
  LaunchedEffect(true, () => void camera.start());
  const take = async () => {
    taking.value = true;
    const photo = await camera.takePhoto();
    taking.value = false;
    if (photo) p.onPhoto(photo);
  };

  Column({ modifier: Modifier.fillMaxWidth(), horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(16) }, () => {
    Box({ modifier: Modifier.fillMaxWidth().aspectRatio(p.kind === "avatar" ? 1 : 4 / 3).heightIn({ max: "60dvh" }).borderRadius(8).clip().background("#000000") }, () => {
      CameraPreview({ camera, contentDescription: stringResource("camera_preview"), modifier: Modifier.fillMaxHeight() });
    });
    if (camera.error) {
      CameraProblem(camera.error.kind);
      ActionButton({ label: stringResource("camera_restart"), loading: camera.isStarting, onClick: () => void camera.start() });
    }
    Row({ wrap: true, verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(12, Arrangement.Center) }, () => {
      RoundButton({ label: stringResource("picture_choose"), icon: Icons.photo, size: 44, onClick: p.onChooseFile });
      Button({
        enabled: camera.isActive, loading: taking.value, onClick: () => void take(),
        leadingIcon: () => Icon(DeviceIcons.camera, { size: 20 }), modifier: Modifier.borderRadius(22),
      }, () => Text(stringResource("camera_take")));
      if (camera.canSwitch) RoundButton({ label: stringResource("camera_switch"), icon: DeviceIcons.turn, size: 44, onClick: () => void camera.switchFacing() });
    });
  });
};
