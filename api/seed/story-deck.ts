import type { Random } from "../src/contexts/media/generated/random.ts";
import { hourOf } from "./clock.ts";
import type { Person } from "./people.ts";
import { TOPICS, type TopicId } from "./text/topics/index.ts";
import type { Story, Topic } from "./text/topics/topic.ts";

export interface Card {
  topicId: TopicId;
  topic: Topic;
  story: Story;
}
export const cardsOf = (topicIds: readonly TopicId[]): Card[] =>
  topicIds.flatMap((topicId) => (TOPICS[topicId] as Topic).stories.map((story) => ({ topicId, topic: TOPICS[topicId], story })));

const suits = ({ story }: Card, person: Person, time: number): boolean => {
  const hour = hourOf(time);
  if (story.hours && (hour < story.hours[0] || hour > story.hours[1])) return false;
  if (story.who === "parent" && !person.isParent) return false;
  if (story.who === "student" && !person.isStudent) return false;
  if (story.who === "worker" && (person.isStudent || !person.employer)) return false;
  return !story.text.includes("{station}") || Boolean(person.city.station);
};
const LOOK_AHEAD = 14;

/** Hands out stories like cards, so one that was just told comes back only after most others had their turn. */
export const createDeck = (random: Random, cards: Card[]) => {
  let ready = random.shuffle(cards);
  let told: Card[] = [];
  return {
    draw: (person: Person, time: number, toldBefore: (story: Story) => boolean = () => false): Card => {
      if (ready.length <= cards.length / 3) {
        ready = [...ready, ...random.shuffle(told)];
        told = [];
      }
      const fits = (card: Card) => suits(card, person, time);
      const fresh = (card: Card) => fits(card) && !toldBefore(card.story);
      const near = ready.slice(0, LOOK_AHEAD);
      const card = near.find((c) => person.interests.has(c.topicId) && fresh(c)) ?? ready.find(fresh) ?? ready.find(fits) ?? told.find(fits) ?? ready[0];
      ready = ready.filter((c) => c !== card);
      told = told.filter((c) => c !== card);
      told.push(card);
      return card;
    },
  };
};
export type Deck = ReturnType<typeof createDeck>;
