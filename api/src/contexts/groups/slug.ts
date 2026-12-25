const MAX_LENGTH = 60;
/** Addresses the website may want for its own pages under /groups/. */
const RESERVED = new Set(["new", "create", "discover", "mine", "feed", "joined"]);

/** "Coffee & Tea Lovers" becomes "coffee-tea-lovers"; a number is added while the address is taken. */
export const createSlug = (name: string, isTaken: (slug: string) => boolean): string => {
  const base = name.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").slice(0, MAX_LENGTH).replace(/^-+|-+$/g, "") || "group";
  let slug = base;
  for (let n = 2; RESERVED.has(slug) || isTaken(slug); n++) slug = `${base}-${n}`;
  return slug;
};
