import { HttpError } from "compose-typescript/network";
import type { ValidationErrors } from "rukun-contract";
import type { SaveResult } from "../../domain/communities/save-result.ts";

/** Turns a 422 into errors per field; every other failure means the server could not help right now. */
export const toSaveResult = async <T>(request: Promise<T>): Promise<SaveResult<T>> => {
  try {
    return { outcome: "ok", value: await request };
  } catch (e) {
    if (!(e instanceof HttpError)) throw e;
    if (e.status === 422) return { outcome: "invalid", errors: (e.body as ValidationErrors).fields };
    return { outcome: "unavailable" };
  }
};

export const nullWhenMissing = async <T>(request: Promise<T>): Promise<T | null> => {
  try {
    return await request;
  } catch (e) {
    if (e instanceof HttpError && e.status === 404) return null;
    throw e;
  }
};
