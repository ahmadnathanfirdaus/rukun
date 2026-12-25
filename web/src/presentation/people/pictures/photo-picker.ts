import { mutableStateOf, remember } from "compose-typescript";
import { rememberFilePicker } from "compose-typescript/files";
import { readImageInfo } from "compose-typescript/image";
import { MAX_ANIMATED_BYTES, MAX_PHOTO_BYTES } from "../../../domain/people/pictures.ts";

export interface PhotoPicker {
  open: () => void;
  /** The last file was not a picture, or too large. */
  readonly hasRefused: boolean;
}

/** Lets the person choose one photo, and looks at its content before anything is done with it. */
export const rememberPhotoPicker = (onPhoto: (photo: File, isAnimated: boolean) => void): PhotoPicker => {
  const refused = remember(() => mutableStateOf(false));
  const check = async (photo: File | undefined) => {
    const info = photo && (await readImageInfo(photo).catch(() => null));
    refused.value = !info || (info.animated && photo.size > MAX_ANIMATED_BYTES);
    if (info && !refused.value) onPhoto(photo, info.animated);
  };
  const picker = rememberFilePicker({ accept: "image/*", maxBytes: MAX_PHOTO_BYTES, onPick: ({ files }) => void check(files[0]) });
  return { open: picker.open, hasRefused: refused.value };
};
