import { commuting, gadgets, homeProjects, neighborhood, rain, work } from "./daily.ts";
import { coffee, cooking, streetFood } from "./food.ts";
import { cats, celebration, family, smallBusiness } from "./home.ts";
import { campus, reading, school } from "./learning.ts";
import { football, hiking, music, photography, sports } from "./leisure.ts";
import { farming, gardening, sea, travel } from "./nature.ts";
import { english, groupTalk, thoughts } from "./short.ts";

export const TOPICS = {
  cooking, streetFood, coffee, commuting, work, rain, neighborhood, homeProjects, gadgets, school, campus, reading, football, sports, hiking, music, photography,
  gardening, farming, sea, travel, family, cats, celebration, smallBusiness, thoughts, english, groupTalk,
};
export type TopicId = keyof typeof TOPICS;
export const TOPIC_IDS = Object.keys(TOPICS) as TopicId[];
