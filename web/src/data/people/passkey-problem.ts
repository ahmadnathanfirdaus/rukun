import { PasskeyError } from "compose-typescript/passkeys";
import type { PasskeyProblem } from "../../domain/people/passkeys.ts";

export const PASSKEYS = "/api/passkeys";
export const problemOf = (error: unknown): PasskeyProblem => {
  if (!(error instanceof PasskeyError)) throw error;
  return error.problem === "network" ? "unavailable" : error.problem;
};
