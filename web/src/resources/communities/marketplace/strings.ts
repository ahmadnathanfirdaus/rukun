import { createStringResources } from "compose-typescript";
import id from "./values/strings.json";
import en from "./values-en/strings.json";

/** Texts of the marketplace and of one listing. */
export const { stringResource, getString } = createStringResources({ default: id, translations: { en } });
