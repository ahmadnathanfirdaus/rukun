import type { Feeling } from "rukun-contract";
import type { PhotoScene } from "../../../src/contexts/media/generated/photos/scenes.ts";

/** Decides which reactions a post gets and which general comments fit. */
export type Tone = "warm" | "funny" | "sad" | "proud" | "tasty" | "beautiful" | "plain";
/** Who could have written it. */
export type Writer = "parent" | "student" | "worker";

/**
 * Texts are templates: "[a|b]" picks one of the choices and "{name}" takes a value from words.ts or from the writer.
 * A comment may carry the answer it gets, as "question => answer".
 */
export interface Story {
  text: string;
  comments: string[];
  photos?: PhotoScene[];
  tone?: Tone;
  feelings?: Feeling[];
  who?: Writer;
  /** Local hours in which it makes sense, both ends included. */
  hours?: [number, number];
}
export interface Topic {
  tone: Tone;
  photos: PhotoScene[];
  feelings: Feeling[];
  comments: string[];
  stories: Story[];
}
