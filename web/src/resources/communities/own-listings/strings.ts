import { createStringResources } from "compose-typescript";
import id from "./values/strings.json";
import en from "./values-en/strings.json";

/** Texts of the table with one's own listings. */
export const { stringResource, getString } = createStringResources({ default: id, translations: { en } });
