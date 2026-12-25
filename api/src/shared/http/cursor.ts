import type { Page } from "rukun-contract";

/** Position in a list sorted by time and id, both descending. */
export interface Cursor {
  at: number;
  id: number;
}

export const parseCursor = (value: string | null): Cursor | null => {
  const [at, id] = (value ?? "").split("_").map(Number);
  return Number.isSafeInteger(at) && Number.isSafeInteger(id) ? { at, id } : null;
};
export const parseLimit = (value: string | null, fallback = 10, max = 50): number => {
  const n = Number(value ?? fallback);
  return Number.isInteger(n) && n > 0 ? Math.min(n, max) : fallback;
};

/** Expects one row more than `limit`; the extra row only tells that there is a next page. */
export const toPage = <R, T>(rows: R[], limit: number, cursorOf: (row: R) => Cursor, toItems: (rows: R[]) => T[]): Page<T> => {
  const visible = rows.slice(0, limit);
  const last = visible.at(-1);
  const cursor = rows.length > limit && last ? cursorOf(last) : null;
  return { items: toItems(visible), nextCursor: cursor && `${cursor.at}_${cursor.id}` };
};
