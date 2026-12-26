import { createStringResources } from "compose-typescript";
import en from "./values/strings.json";
import id from "./values-id/strings.json";

/** Texts of the table with one's own listings. */
export const { stringResource, getString } = createStringResources({ default: en, translations: { id } });
