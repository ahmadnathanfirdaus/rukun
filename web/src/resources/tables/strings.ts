import { createStringResources } from "compose-typescript";
import en from "./values/strings.json";
import id from "./values-id/strings.json";

/** Words that every table with pages needs. Import it only in parts with a table. */
export const { getString } = createStringResources({ default: en, translations: { id } });
