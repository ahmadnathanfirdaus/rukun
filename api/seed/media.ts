import type { Database } from "bun:sqlite";
import type { Picture } from "../src/contexts/media/generated/pictures.ts";
import { inserter } from "./insert.ts";

/** Registers generated pictures as if their owner had uploaded them. */
export const createMediaLibrary = (db: Database) => {
  const insert = inserter(db, "media", ["id", "owner_id", "kind", "url", "width", "height", "alt", "created_at"]);
  let id = 0;
  return {
    add: (ownerId: number, { url, width, height, alt }: Picture, at: number): number => {
      insert(++id, ownerId, "image", url, width, height, alt, at);
      return id;
    },
  };
};
export type MediaLibrary = ReturnType<typeof createMediaLibrary>;
