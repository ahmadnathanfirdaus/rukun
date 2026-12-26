import type { Database } from "bun:sqlite";
import type { Interest } from "rukun-contract";
import { inserter } from "./insert.ts";
import type { Person } from "./people.ts";
import type { TopicId } from "./text/topics/index.ts";

/** The subjects of the sample texts that people would also name as an interest. */
const INTEREST_OF: Partial<Record<TopicId, Interest>> = {
  reading: "books", coffee: "coffee", cooking: "cooking", farming: "farming", football: "football", gadgets: "gadgets", gardening: "gardening", hiking: "hiking",
  music: "music", cats: "pets", photography: "photography", sea: "sea", sports: "sports", streetFood: "street_food", commuting: "trains", travel: "travel",
};

/** Follows from what people write about, so a profile fits the posts below it. */
export const seedInterests = (db: Database, people: Person[]): void => {
  const insert = inserter(db, "user_interests", ["user_id", "interest"]);
  for (const person of people) {
    for (const topic of person.interests) {
      const interest = INTEREST_OF[topic];
      if (interest) insert(person.id, interest);
    }
  }
};
