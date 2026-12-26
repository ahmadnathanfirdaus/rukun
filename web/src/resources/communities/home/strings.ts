import { createStringResources } from "compose-typescript";
import en from "./values/strings.json";
import id from "./values-id/strings.json";

/** The few texts the home page needs. Kept apart, so it does not load all the others. */
export const { stringResource, getString } = createStringResources({ default: en, translations: { id } });
