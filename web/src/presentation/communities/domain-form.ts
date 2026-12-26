import { FormState, type FormScope } from "compose-typescript";
import type { FieldErrors, SaveResult } from "../../domain/communities/save-result.ts";
import { pageLanguage } from "../../resources/locales.ts";
import { getString } from "../../resources/communities/strings.ts";
import { errorsFrom, rulesFrom } from "../shared/domain-rules.ts";
import { sayProblem } from "./field-error.ts";

export interface DomainFormOptions<Values, Saved> {
  initial: Values;
  /** The fields that can be wrong. */
  fields: readonly (keyof Values & string)[];
  validate: (values: Values) => FieldErrors;
  save: (values: Values) => Promise<SaveResult<Saved>>;
  onSaved: (saved: Saved) => void;
}

/** A form whose rules come from the domain, and whose answer comes from a repository. */
export const createDomainForm = <Values extends object, Saved>(scope: FormScope, { initial, fields, validate, save, onSaved }: DomainFormOptions<Values, Saved>): FormState<Values> =>
  new FormState<Values>({
    scope, initial, rules: rulesFrom(fields, validate, sayProblem),
    onSubmit: async (values, { signal }) => {
      const result = await save(values).catch((): SaveResult<Saved> => ({ outcome: "unavailable" }));
      if (signal.aborted) return undefined;
      if (result.outcome === "invalid") return { errors: errorsFrom(result.errors, sayProblem) };
      if (result.outcome === "unavailable") return { errors: { "": () => getString(pageLanguage(), "notice_not_saved") } };
      onSaved(result.value);
      return undefined;
    },
  });
