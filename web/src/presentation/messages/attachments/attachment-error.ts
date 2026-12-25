/** Why trying the same file again is pointless. */
export type AttachmentProblem = "unreadable" | "too_large" | "refused" | "storage_full";

export class AttachmentError extends Error {
  constructor(readonly problem: AttachmentProblem) {
    super(`The file cannot be sent: ${problem}`);
    this.name = "AttachmentError";
  }
}

/** What the server says about a file it will not take. Anything else is worth another try. */
export const problemOf = (error: unknown): AttachmentProblem | null => {
  if (error instanceof AttachmentError) return error.problem;
  const status = (error as { status?: number } | null)?.status;
  return status === 413 ? "storage_full" : status === 422 ? "refused" : null;
};
