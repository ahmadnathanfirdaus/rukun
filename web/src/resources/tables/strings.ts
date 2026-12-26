import { createStringResources } from "compose-typescript";
import id from "./values/strings.json";
import en from "./values-en/strings.json";

/** Words that every table with pages needs. Import it only in parts with a table. */
export const { getString } = createStringResources({ default: id, translations: { en } });
