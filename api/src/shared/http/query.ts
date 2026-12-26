import { ValidationFailed } from "./errors.ts";

/** One of the options; the first when it was left out. */
export const readOption = <T extends string>(query: URLSearchParams, name: string, options: readonly [T, ...T[]]): T => {
  const text = query.get(name);
  if (!text) return options[0];
  const option = options.find((o) => o === text);
  if (!option) throw new ValidationFailed({ [name]: "invalid" });
  return option;
};

/** Number of a page in a table, from 1. */
export const readPage = (query: URLSearchParams): number => {
  const text = query.get("page") || "1";
  if (!/^[1-9]\d{0,6}$/.test(text)) throw new ValidationFailed({ page: "invalid" });
  return Number(text);
};

const MAX_IDS = 100;
/** "3,8,12" */
export const readIds = (query: URLSearchParams): number[] => {
  const ids = (query.get("ids") ?? "").split(",").filter(Boolean);
  if (!ids.length) throw new ValidationFailed({ ids: "required" });
  if (ids.length > MAX_IDS) throw new ValidationFailed({ ids: "too_long" });
  if (ids.some((id) => !/^[1-9]\d{0,14}$/.test(id))) throw new ValidationFailed({ ids: "invalid" });
  return [...new Set(ids.map(Number))];
};
