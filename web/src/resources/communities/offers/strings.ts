import { createStringResources } from "compose-typescript";
import id from "./values/strings.json";
import en from "./values-en/strings.json";

export const { stringResource } = createStringResources({ default: id, translations: { en } });
