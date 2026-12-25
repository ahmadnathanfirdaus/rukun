import { processImage, type CropOptions } from "compose-typescript/image";
import { PICTURE_SHAPE, type PictureKind } from "../../../domain/people/pictures.ts";

/** Cuts the picture out of a photo on this device. Without a crop, as for moving pictures, only its private data goes. */
export type MakePicture = (kind: PictureKind, photo: File, crop: CropOptions | null, signal: AbortSignal) => Promise<File>;

export const makePicture: MakePicture = async (kind, photo, crop, signal) => {
  if (!crop) return (await processImage(photo, { signal })).file;
  const { width, height } = PICTURE_SHAPE[kind];
  return (await processImage(photo, { ...crop, resize: { width, height, fit: "cover" }, format: "auto", quality: 0.85, signal })).file;
};
