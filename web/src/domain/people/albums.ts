import type { PhotoMonth } from "rukun-contract";

export interface AlbumYear {
  year: string;
  count: number;
  /** The newest first, as they come. */
  months: PhotoMonth[];
}
export const byYear = (months: readonly PhotoMonth[]): AlbumYear[] => {
  const years = new Map<string, AlbumYear>();
  for (const month of months) {
    const year = month.month.slice(0, 4);
    const album = years.get(year) ?? { year, count: 0, months: [] };
    album.months.push(month);
    album.count += month.count;
    years.set(year, album);
  }
  return [...years.values()];
};
