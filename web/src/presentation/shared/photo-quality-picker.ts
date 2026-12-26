import { type ImagePresetName } from "compose-typescript/image";
import { ImageQualityPicker } from "compose-typescript/ui/image";
import { stringResource } from "../../resources/common/strings.ts";
import { PHOTO_QUALITY_KEY } from "./photo-quality.ts";

export interface PhotoQualityChoicesProps {
  files: readonly Blob[];
  value: ImagePresetName;
  onValueChange: (value: ImagePresetName) => void;
}

export const PhotoQualityChoices = (p: PhotoQualityChoicesProps) => {
  ImageQualityPicker({
    ...p, storageKey: PHOTO_QUALITY_KEY, label: stringResource("photo_quality"),
    labels: {
      original: stringResource("quality_original"), high: stringResource("quality_high"),
      medium: stringResource("quality_medium"), small: stringResource("quality_small"),
    },
    descriptions: { original: stringResource("quality_original_hint"), small: stringResource("quality_small_hint") },
    sizeText: (size) => stringResource("about_size", size),
  });
};
