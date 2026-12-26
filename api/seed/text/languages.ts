import indonesian from "./indonesian.json";
import { TOPICS, type TopicId } from "./topics/index.ts";
import { REPLIES, SHARE_TEXTS, THANKS } from "./topics/short.ts";
import { ANY_COMMENTS, TONE_CLOSINGS, TONE_COMMENTS } from "./topics/tones.ts";
import type { Story, Tone } from "./topics/topic.ts";
import { DAY_NAMES, PARTS_OF_DAY, WORDS } from "./words.ts";

/** Most people write in English and some in Indonesian. Whoever answers a post uses its language. */
export type Language = "en" | "id";
export const LANGUAGES: readonly Language[] = ["en", "id"];

/** Everything that posts and comments are made of. */
export interface LanguageTexts {
  topics: Partial<Record<TopicId, { comments: readonly string[]; stories: readonly Story[] }>>;
  toneComments: Record<Tone, readonly string[]>;
  toneClosings: Record<Tone, readonly string[]>;
  anyComments: readonly string[];
  shareTexts: readonly string[];
  replies: readonly string[];
  thanks: readonly string[];
  words: Record<string, readonly string[]>;
  /** From Sunday, as getDay() counts. */
  dayNames: readonly string[];
  partsOfDay: Record<keyof typeof PARTS_OF_DAY, string>;
}
export const TEXTS: Record<Language, LanguageTexts> = {
  en: {
    topics: TOPICS, toneComments: TONE_COMMENTS, toneClosings: TONE_CLOSINGS, anyComments: ANY_COMMENTS, shareTexts: SHARE_TEXTS, replies: REPLIES, thanks: THANKS,
    words: WORDS, dayNames: DAY_NAMES, partsOfDay: PARTS_OF_DAY,
  },
  // JSON knows no unions such as the names of the photo scenes. The test of the sample data draws every one of them.
  id: indonesian as unknown as LanguageTexts,
};
