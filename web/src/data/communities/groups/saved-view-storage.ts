import type { SavedView, SavedViewStorage } from "../../../domain/communities/groups/group-care.ts";

const KEY = "rukun-member-views";
const isView = (value: unknown): value is SavedView =>
  typeof value === "object" && value !== null && typeof (value as SavedView).id === "string" && typeof (value as SavedView).name === "string";

/** On this device, for every group this person looks after. */
export const savedViewStorage: SavedViewStorage = {
  read: () => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      return Array.isArray(saved) ? saved.filter(isView) : [];
    } catch {
      return [];
    }
  },
  write: (views) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(views));
    } catch {
      // They still count until the tab is closed.
    }
  },
};
