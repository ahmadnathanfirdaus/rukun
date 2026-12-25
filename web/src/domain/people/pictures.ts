/** The two pictures of a profile. The names are also the purposes of their uploads. */
export type PictureKind = "avatar" | "cover";
export const PICTURE_FIELD = { avatar: "avatarUrl", cover: "coverUrl" } as const satisfies Record<PictureKind, string>;

interface PictureShape {
  /** Size to send in pixels. Large enough for sharp screens; smaller photos are not enlarged. */
  width: number;
  height: number;
  /** Zooming in while cutting stops here, before it only shows blocks. */
  minSide: number;
}
export const PICTURE_SHAPE: Record<PictureKind, PictureShape> = {
  avatar: { width: 720, height: 720, minSide: 160 },
  cover: { width: 1920, height: 720, minSide: 200 },
};

/** Photos are made smaller on the device first, so a large one from a phone is fine. */
export const MAX_PHOTO_BYTES = 50 * 1024 * 1024;
/** Moving pictures go as they are, so for those the limit of the server counts. */
export const MAX_ANIMATED_BYTES = 10 * 1024 * 1024;
