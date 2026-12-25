import { createStringResources } from "compose-typescript";
import id from "./values/strings.json";
import en from "./values-en/strings.json";

/** The few texts the home page needs. Kept apart, so it does not load all the others. */
export const { stringResource, getString } = createStringResources({ default: id, translations: { en } });
