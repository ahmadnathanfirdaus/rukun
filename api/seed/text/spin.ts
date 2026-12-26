import type { Random } from "../../src/contexts/media/generated/random.ts";
import { WORDS } from "./words.ts";

/** Values already chosen for one text, so its comments can mention the same dish or cat. */
export type Slots = Record<string, string>;

const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

/** Fills a template: "[a|b]" becomes one of the choices, "{word}" a value from the slots or the word lists. "{Word}" starts with a capital. */
export const fill = (template: string, random: Random, slots: Slots, words = WORDS): string =>
  template
    .replace(/\[([^\][]*)\]/g, (_, choices: string) => random.pick(choices.split("|")))
    .replace(/\{(\p{L}+)\}/gu, (_, name: string) => {
      const key = name.charAt(0).toLowerCase() + name.slice(1);
      slots[key] ??= random.pick(words[key] ?? raise(key));
      return key === name ? slots[key] : capitalize(slots[key]);
    });
const raise = (key: string): never => {
  throw new Error(`Unknown word {${key}} in the sample texts`);
};
