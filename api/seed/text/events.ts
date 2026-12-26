import type { EventScene } from "../../src/contexts/media/generated/banners/event.ts";

export interface EventIdea {
  title: string;
  description: string;
  scene: EventScene;
  /** Local start hour and length in hours. */
  start: number;
  hours: number;
}
export const EVENT_IDEAS: readonly EventIdea[] = [
  { title: "Backyard Acoustic Concert", scene: "concert", start: 19, hours: 3, description: "Six acts from {city} and nearby, a small stage, and a warm sound. Bring your own mat. Drinks are sold by the neighbors.\n\nEntry is free, there's a tip box for the musicians." },
  { title: "Weekend Music Stage", scene: "concert", start: 16, hours: 6, description: "Everything from angklung to school bands. If you'd like to play, you can sign up until three days before the event." },
  { title: "Village Night Market", scene: "market", start: 17, hours: 5, description: "[Thirty|Twenty-five] stalls with food and crafts made by people from {city}. Bring your own shopping bag and you'll get a small discount." },
  { title: "Second-Hand Market", scene: "market", start: 16, hours: 5, description: "Books, clothes, furniture, toys. Come early if you want the good stuff. Whatever is left goes to the community center." },
  { title: "Neighborhood 5K Morning Run", scene: "run", start: 6, hours: 3, description: "Flat route, closed roads, and water at kilometers two and four. Walking is fine. Pushing a stroller is fine too." },
  { title: "Morning Walk and Breakfast", scene: "run", start: 6, hours: 4, description: "We start at {place} and finish at a long table. Every family brings one dish to share." },
  { title: "Phone Photography Class", scene: "workshop", start: 9, hours: 4, description: "Learn about light and angles, then go out and practice around {place}. There's room for [twenty|thirty] people." },
  { title: "Composting Workshop", scene: "workshop", start: 9, hours: 3, description: "Bring vegetable scraps from your kitchen and go home with your first compost bucket. Works in small houses too." },
  { title: "Bookkeeping for Small Businesses", scene: "workshop", start: 13, hours: 3, description: "For people with a shop or a business at home. We'll practice with a notebook and a simple spreadsheet. Free of charge." },
  { title: "Short Story Workshop", scene: "workshop", start: 14, hours: 3, description: "Two hours of writing, one hour of reading to each other. You don't need experience, just one memory you'd like to tell." },
  { title: "Open-Air Movie Night", scene: "cinema", start: 19, hours: 3, description: "A family movie on the field at {place}. Bring a mat and a jacket. There will be corn on the cob, and dads commenting on the plot." },
  { title: "Local Short Film Night", scene: "cinema", start: 19, hours: 3, description: "Nine short films by young people from {city}, followed by a talk with the people who made them." },
  { title: "Neighborhood Football Tournament", scene: "tournament", start: 8, hours: 9, description: "[Twelve|Sixteen] teams, one trophy, and a lot of pride. Sign up with the head of your block." },
  { title: "Friendly Futsal Night", scene: "tournament", start: 19, hours: 3, description: "No prizes, just wet socks and new friends. We still need two teams." },
  { title: "Kite Festival", scene: "kites", start: 9, hours: 8, description: "A contest for the most beautiful kite, a workshop where children build their own, and hopefully a clear sky over {city}." },
  { title: "Kite Afternoon with the Kids", scene: "kites", start: 15, hours: 3, description: "Bring a kite or make one with us. We'll have bamboo, paper, and glue." },
  { title: "Night of a Thousand Lanterns", scene: "lanterns", start: 18, hours: 4, description: "Paper lanterns made by the neighborhood, all lit together along {place}. They have small lamps inside, no candles." },
  { title: "Dance and Storytelling Evening", scene: "lanterns", start: 18, hours: 3, description: "Children's dance groups from three districts, and at the end a story from a grandmother who has never needed notes." },
  { title: "Plant a Hundred Trees", scene: "planting", start: 7, hours: 4, description: "We have the seedlings and the tools, you bring a hat and drinking water. Every tree is named after the person who planted it." },
  { title: "{city} River Clean-Up", scene: "planting", start: 7, hours: 4, description: "Gloves and sacks are provided. Afterwards we'll eat together on the riverbank. Wear shoes that can get dirty." },
  { title: "Family Camping Night", scene: "camping", start: 14, hours: 20, description: "Campfire, cooking together, and stars. We have some tents to lend, but not many." },
  { title: "Hiking for Beginners", scene: "camping", start: 6, hours: 9, description: "A short trail, an experienced guide, and plenty of breaks. We'll learn how to pack a bag and how to bring our trash back down." },
  { title: "Reunion Lunch", scene: "reunion", start: 11, hours: 4, description: "How many years has it been? Just come, you don't have to explain anything. Bring old photos if you have some." },
  { title: "Book Swap and Afternoon Tea", scene: "reunion", start: 15, hours: 3, description: "Bring a book you love and go home with a book somebody else loves." },
  { title: "Lunch with the Neighbors", scene: "reunion", start: 11, hours: 3, description: "One long table at {place}, one dish from every house. If you're new here, we'd especially like to meet you." },
  { title: "Book and Plant Fair", scene: "market", start: 15, hours: 6, description: "Two hobbies that both fill up your house. There's a table for swapping seedlings and a reading corner for children." },
  { title: "Cooking Class: {Dish}", scene: "workshop", start: 9, hours: 4, description: "Led by women from {place} who have been cooking it since they were teenagers. We eat what we make." },
  { title: "Bike Ride Around {city}", scene: "run", start: 6, hours: 4, description: "[Twenty|Fifteen] kilometers at an easy pace, with three stops for food. Helmets are a must." },
  { title: "Vegetable Planting at the Community Garden", scene: "planting", start: 8, hours: 3, description: "Water spinach, amaranth, and tomatoes for the shared kitchen. Children may hold the hose." },
  { title: "Poetry and Music Night", scene: "concert", start: 19, hours: 3, description: "Open stage: read your own poem, read a friend's, or just sit and listen." },
];
/** Hosted by the demo user, in this order: soon, later, past. */
export const DEMO_EVENTS = ["Book Swap and Afternoon Tea", "Lunch with the Neighbors", "{city} River Clean-Up"] as const;
