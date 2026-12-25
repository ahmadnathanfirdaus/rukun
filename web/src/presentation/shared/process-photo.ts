import { IMAGE_PRESETS, processImage, type ImagePresetName } from "compose-typescript/image";

export const processPhoto = async (photo: File, quality: ImagePresetName, signal?: AbortSignal): Promise<File> => {
  // HEIC from iPhones opens in few browsers, so it never leaves this device as it is.
  const isHeic = /heic|heif/i.test(photo.type) || /\.hei[cf]$/i.test(photo.name);
  const options = isHeic && quality === "original" ? { format: "jpeg" as const, quality: 0.92 } : IMAGE_PRESETS[quality];
  return (await processImage(photo, { ...options, signal })).file;
};
