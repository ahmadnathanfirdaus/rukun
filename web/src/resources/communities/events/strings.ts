import { createStringResources } from "compose-typescript";
import en from "./values/strings.json";
import id from "./values-id/strings.json";

/** Texts of the pages about events. */
export const { stringResource, getString } = createStringResources({ default: en, translations: { id } });
