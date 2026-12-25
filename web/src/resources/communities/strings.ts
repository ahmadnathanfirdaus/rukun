import { createStringResources } from "compose-typescript";
import id from "./values/strings.json";
import en from "./values-en/strings.json";

/** Texts that groups, events, and the marketplace share: forms, notices, and errors. */
export const { stringResource, getString } = createStringResources({ default: id, translations: { en } });
