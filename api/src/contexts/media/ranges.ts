export interface ByteRange {
  start: number;
  /** Included. */
  end: number;
}

/**
 * Reads a Range header with a single range. null means "send everything": there is no header, it is malformed,
 * or it asks for several ranges at once, which the standard allows to ignore. "outside" is answered with 416.
 */
export const parseRange = (header: string | null, size: number): ByteRange | "outside" | null => {
  const [, from, to] = /^bytes=\s*(\d*)\s*-\s*(\d*)\s*$/i.exec(header ?? "") ?? [];
  if (from === undefined || (!from && !to)) return null;
  if (!from) {
    const length = Math.min(Number(to), size);
    return length > 0 ? { start: size - length, end: size - 1 } : "outside";
  }
  const start = Number(from);
  const end = to ? Math.min(Number(to), size - 1) : size - 1;
  if (to && Number(to) < start) return null;
  return start < size ? { start, end } : "outside";
};

/** Whether the part the browser already has belongs to this very file. Weak tags are not enough for joining bytes. */
export const isSameFile = (ifRange: string | null, etag: string, lastModified: string): boolean =>
  ifRange === null || ifRange === etag || ifRange === lastModified;

export const matchesTag = (ifNoneMatch: string | null, etag: string): boolean =>
  ifNoneMatch !== null && ifNoneMatch.split(",").some((tag) => tag.trim() === "*" || tag.trim().replace(/^W\//, "") === etag);
