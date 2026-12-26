import { createStringResources } from "compose-typescript";
import en from "./values/strings.json";
import id from "./values-id/strings.json";

/** Texts that groups, events, and the marketplace share: forms, notices, and errors. */
export const { stringResource, getString } = createStringResources({ default: en, translations: { id } });
