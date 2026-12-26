import type { FormErrors, FormRules, Rule } from "compose-typescript";
import type { ValidationErrors } from "rukun-contract";

type FieldErrors = ValidationErrors["fields"];
/** What a code of the domain or of the server means in words, in the language of the page. */
export type SayProblem = (field: string, code: FieldErrors[string]) => string;

/** For texts that are asked for outside of composing: rules run in ViewModels. */
export const pageLanguage = (): string => document.documentElement.lang || "id";

/**
 * Turns one check of the domain into rules of a form. The domain keeps deciding what is right, with the same codes as the
 * server, and the form of the framework decides when a field says so.
 */
export const rulesFrom = <T extends object>(fields: readonly (keyof T & string)[], check: (values: T) => FieldErrors, say: SayProblem): FormRules<T> => {
  const ruleFor = (field: string): Rule<unknown, T> => (_, { values }) => {
    const code = check(values)[field];
    return code ? () => say(field, code) : null;
  };
  return Object.fromEntries(fields.map((field) => [field, ruleFor(field)])) as unknown as FormRules<T>;
};

/** What the server did not accept, for the fields it is about. */
export const errorsFrom = (errors: FieldErrors, say: SayProblem): FormErrors =>
  Object.fromEntries(Object.entries(errors).flatMap(([field, code]) => (code ? [[field, () => say(field, code)]] : [])));
