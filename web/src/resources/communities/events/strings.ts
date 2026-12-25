import { createStringResources } from "compose-typescript";
import id from "./values/strings.json";
import en from "./values-en/strings.json";

/** Texts of the pages about events. */
export const { stringResource, getString } = createStringResources({ default: id, translations: { en } });
