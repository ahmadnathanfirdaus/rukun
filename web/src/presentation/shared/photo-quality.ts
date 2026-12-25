import { lazyComposable } from "compose-typescript";
import { readImageQuality, type ImagePresetName } from "compose-typescript/image";

export const PHOTO_QUALITY_KEY = "rukun-photo-quality";
const DEFAULT: ImagePresetName = "high";
const CHOICES: readonly string[] = ["original", "high", "medium", "small"] satisfies ImagePresetName[];

/** The choice made last time on this device. */
export const savedPhotoQuality = (): ImagePresetName => {
  const saved = readImageQuality(PHOTO_QUALITY_KEY);
  return saved && CHOICES.includes(saved) ? (saved as ImagePresetName) : DEFAULT;
};

/** Lets people choose how large their photos are sent, with the size of each choice. */
export const PhotoQualityPicker = lazyComposable(() => import("./photo-quality-picker.ts").then((m) => m.PhotoQualityChoices));

/** Makes a photo ready to send: without location data, at the chosen size, and in a type every browser shows. */
export const preparePhoto = async (photo: File, quality: ImagePresetName, signal?: AbortSignal): Promise<File> => {
  // Working on pictures takes a lot of code, which people who only read never need.
  const { processPhoto } = await import("./process-photo.ts");
  return processPhoto(photo, quality, signal);
};
