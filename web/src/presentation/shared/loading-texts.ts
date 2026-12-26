import { CompositionLocalProvider, type Content } from "compose-typescript";
import { LocalLoadingLabels } from "compose-typescript/ui";
import { stringResource } from "../../resources/common/strings.ts";

/** Gives every list and loading state of the framework its words in the language of the page. */
export const LoadingTexts = (content: Content) => {
  CompositionLocalProvider([LocalLoadingLabels.provides({
    loading: stringResource("loading"), failed: stringResource("load_failed"), retry: stringResource("retry"), empty: stringResource("empty"),
  })], content);
};
