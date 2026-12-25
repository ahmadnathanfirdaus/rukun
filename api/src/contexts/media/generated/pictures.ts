import { avatarSeed, drawAvatar, type Look } from "./avatar.ts";
import { drawCover } from "./banners/cover.ts";
import { drawEvent, eventSeed, type EventScene } from "./banners/event.ts";
import { drawGroup, groupSeed, type GroupTheme } from "./banners/group.ts";
import { describeListing, drawListing, listingSeed, type ProductKind } from "./listing.ts";
import { describePhoto, drawPhoto, photoSeed, type PhotoScene } from "./photos/scenes.ts";

const DRAW = { avatar: drawAvatar, cover: drawCover, photo: drawPhoto, group: drawGroup, event: drawEvent, listing: drawListing };
export type PictureKind = keyof typeof DRAW;
export const PICTURE_KINDS = Object.keys(DRAW) as PictureKind[];
export const isPictureKind = (kind: string): kind is PictureKind => Object.hasOwn(DRAW, kind);
export const drawPicture = (kind: PictureKind, seed: number): string => DRAW[kind](seed);
export const pictureUrl = (kind: PictureKind, seed: number): string => `/media/generated/${kind}/${seed}.svg`;

/** Addresses of pictures that fit what a seeder writes. `variant` may be any whole number from 0. */
export const avatarUrl = (look: Look, variant: number): string => pictureUrl("avatar", avatarSeed(look, variant));
export const coverUrl = (variant: number): string => pictureUrl("cover", variant);
export const groupUrl = (theme: GroupTheme, variant: number): string => pictureUrl("group", groupSeed(theme, variant));
export const eventUrl = (scene: EventScene, variant: number): string => pictureUrl("event", eventSeed(scene, variant));

export interface Picture {
  url: string;
  width: number;
  height: number;
  alt: string;
}
export const photoPicture = (scene: PhotoScene, variant: number, portrait = false): Picture => {
  const seed = photoSeed(scene, variant, portrait);
  const { width, height, alt } = describePhoto(seed);
  return { url: pictureUrl("photo", seed), width, height, alt };
};
export const listingPicture = (kind: ProductKind, variant: number): Picture & Pick<ReturnType<typeof describeListing>, "category" | "colorName"> => {
  const seed = listingSeed(kind, variant);
  const { category, colorName, alt } = describeListing(seed);
  return { url: pictureUrl("listing", seed), width: 900, height: 900, alt, category, colorName };
};
