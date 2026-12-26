import { Alignment, Box, Modifier, lazyComposable, rememberDelayedVisible } from "compose-typescript";
import { CircularProgressIndicator } from "compose-typescript/ui";
import { stringResource as common } from "../../../resources/common/strings.ts";
import { ErrorNotice } from "../../shared/states.ts";

/** Room for what comes, so the dialog does not grow much. */
const Arriving = () => {
  const isSlow = rememberDelayedVisible(true).value;
  Box({ modifier: Modifier.fillMaxWidth().height("min(420px, 50dvh)"), contentAlignment: Alignment.Center }, () => {
    if (isSlow) CircularProgressIndicator({ label: common("loading") });
  });
};
const options = { placeholder: () => Arriving(), error: (_: unknown, retry: () => void) => ErrorNotice(retry) };

/** The dialog opens at once; the camera and the cropper are downloads of their own. */
export const CameraStep = lazyComposable(() => import("./camera-step.ts").then((m) => m.CameraStep), options);
export const CropStep = lazyComposable(() => import("./crop-step.ts").then((m) => m.CropStep), options);
