import { CompositionLocalProvider, rememberLocale, type Content } from "compose-typescript";
import { LocalSelectLabels } from "compose-typescript";
import { LocalStepperLabels } from "compose-typescript/ui";
import { getString, stringResource } from "../../resources/fields/strings.ts";

/** Gives fields with a list to search in, and the steps of long forms, their words. Import it only in parts that have one. */
export const FieldTexts = (content: Content) => {
  const locale = rememberLocale();
  CompositionLocalProvider([
    LocalSelectLabels.provides({
      search: stringResource("search"), clear: stringResource("clear"), close: stringResource("close"), done: stringResource("done"),
      loading: stringResource("loading"), empty: stringResource("empty"), failed: stringResource("failed"), retry: stringResource("retry"),
      results: (count) => getString(locale, "results", count), chosen: (count) => getString(locale, "chosen", count),
      remove: (name) => getString(locale, "remove_choice", name), chooseAll: (count) => getString(locale, "choose_all", count),
    }),
    LocalStepperLabels.provides({
      done: stringResource("step_done"), error: stringResource("step_error"), optional: stringResource("step_optional"),
      progress: (step, count) => getString(locale, "step_progress", step, count),
    }),
  ], content);
};
