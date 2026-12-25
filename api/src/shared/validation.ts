import { ValidationFailed, type FieldErrors } from "./http/errors.ts";

/** Reads fields from an untrusted object and collects every problem before failing once. */
export const createReader = (input: Record<string, unknown>) => {
  const errors: FieldErrors = {};
  const fail = (field: string, code: FieldErrors[string]) => void (errors[field] ??= code);

  return {
    fail,
    /** Trimmed text; "" when optional and missing. Never longer than `max`, so what looks at it next has little to do even when it is refused. */
    text(field: string, { max, min = 1, optional = false }: { max: number; min?: number; optional?: boolean }): string {
      const value = typeof input[field] === "string" ? input[field].trim() : "";
      if (!value) {
        if (!optional) fail(field, "required");
      } else if (value.length > max) fail(field, "too_long");
      else if (value.length < min) fail(field, "too_short");
      return value.slice(0, max);
    },
    oneOf<T extends string>(field: string, options: readonly T[], fallback?: T): T {
      const value = input[field];
      const found = options.find((o) => o === value);
      if (found) return found;
      if (value != null || fallback === undefined) fail(field, value == null ? "required" : "invalid");
      return fallback ?? options[0];
    },
    optionalOneOf<T extends string>(field: string, options: readonly T[]): T | null {
      if (input[field] == null) return null;
      const found = options.find((o) => o === input[field]);
      if (!found) fail(field, "invalid");
      return found ?? null;
    },
    id(field: string): number | null {
      const value = input[field];
      if (value == null) return null;
      if (Number.isSafeInteger(value) && (value as number) > 0) return value as number;
      fail(field, "invalid");
      return null;
    },
    ids(field: string, max: number): number[] {
      const value = input[field] ?? [];
      if (!Array.isArray(value) || value.some((v) => !Number.isSafeInteger(v) || v <= 0)) fail(field, "invalid");
      else if (value.length > max) fail(field, "too_long");
      else return [...new Set(value as number[])];
      return [];
    },
    has: (field: string) => input[field] !== undefined,
    raw: (field: string) => input[field],
    /** Throws a 422 when anything above went wrong. */
    done(): void {
      if (Object.keys(errors).length) throw new ValidationFailed(errors);
    },
  };
};
