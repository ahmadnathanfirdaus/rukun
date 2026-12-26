import { Arrangement, Column, Modifier, Row } from "compose-typescript";
import { Button, Text } from "compose-typescript/ui";
import { rememberImageCropper, type CropOptions } from "compose-typescript/image";
import { ImageCropper } from "compose-typescript/ui/image";
import { PICTURE_SHAPE, type PictureKind } from "../../../domain/people/pictures.ts";
import { stringResource } from "../../../resources/people/profile-editor/strings.ts";
import { ActionButton } from "../../shared/buttons.ts";
import { Icons } from "../../shared/icons.ts";

export interface CropStepProps {
  kind: PictureKind;
  photo: File;
  onChooseFile: () => void;
  onUse: (crop: CropOptions) => void;
}

/** Chooses the part of the photo that shows on the profile. */
export const CropStep = ({ kind, photo, onChooseFile, onUse }: CropStepProps) => {
  const { width, height, minSide } = PICTURE_SHAPE[kind];
  const cropper = rememberImageCropper({ aspectRatio: width / height, minSide });
  const use = () => {
    const crop = cropper.toOptions();
    if (crop) onUse(crop);
  };
  Column({ modifier: Modifier.fillMaxWidth(), verticalArrangement: Arrangement.spacedBy(16) }, () => {
    ImageCropper({
      state: cropper, src: photo, shape: kind === "avatar" ? "circle" : "rectangle", grid: kind === "cover",
      labels: {
        area: stringResource("crop_area"), hint: stringResource("crop_hint"), zoom: stringResource("crop_zoom"),
        rotateLeft: stringResource("crop_left"), rotateRight: stringResource("crop_right"), reset: stringResource("crop_reset"),
        failed: stringResource("crop_failed"),
      },
    });
    Row({ modifier: Modifier.fillMaxWidth(), wrap: true, horizontalArrangement: Arrangement.spacedBy(8, Arrangement.End) }, () => {
      ActionButton({ label: stringResource("picture_other"), icon: Icons.photo, onClick: onChooseFile, modifier: Modifier.heightIn({ min: 44 }) });
      Button({ enabled: cropper.isReady, onClick: use }, () => Text(stringResource("picture_use")));
    });
  });
};
