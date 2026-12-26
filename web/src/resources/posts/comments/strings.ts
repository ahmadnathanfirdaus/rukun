import { createStringResources } from "compose-typescript";
import en from "./values/strings.json";
import id from "./values-id/strings.json";

/** Words of the comments. Downloaded with them. */
export const { stringResource, getString } = createStringResources({ default: en, translations: { id } });
