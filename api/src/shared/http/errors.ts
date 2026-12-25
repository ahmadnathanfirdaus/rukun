import type { ValidationErrors } from "rukun-contract";

export type FieldErrors = ValidationErrors["fields"];

export class NotFound extends Error {}
export class Unauthorized extends Error {}
/** The viewer is known, but may not do this. */
export class Forbidden extends Error {}
/** Maps each invalid field to an error code. The website translates the codes. */
export class ValidationFailed extends Error {
  constructor(readonly fields: FieldErrors) {
    super("Invalid data");
  }
}
/** The request does not fit the current state. `body` is sent along, so the browser can continue from there. */
export class Conflict extends Error {
  constructor(readonly body: unknown) {
    super("The state has changed");
  }
}
/** This person may not store any more files. */
export class StorageFull extends Error {}
export class TooManyRequests extends Error {
  constructor(readonly retryAfterSeconds: number) {
    super("Too many requests");
  }
}
