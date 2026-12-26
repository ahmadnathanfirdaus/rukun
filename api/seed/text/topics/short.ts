import type { Story, Topic } from "./topic.ts";

/** One or two lines, often shown on a colored background. */
export const thoughts: Topic = {
  tone: "warm", photos: [], feelings: ["happy", "tired", "grateful"],
  comments: ["Agreed", "This is so me", "That's deep", "Thanks, I needed to read this today", "Put it on a mug", "Haha, true", "Ouch, that one hit"],
  stories: [
    "Resting is part of the job.", "Slow people get there too.", "That's enough for today. We'll try again tomorrow.",
    "Drink some water, text your mom back, go to bed early.", "Not every group chat needs an answer tonight.", "To everyone who's trying hard and not telling anyone: I see you.",
    "My goal for this {day}: lie down and not feel guilty about it.", "If you're tired, sit down. The world isn't going anywhere.", "Turns out happiness is warm rice, an egg, and nobody in a hurry.",
    "Small thing that made my day: [the bus left right away|every light was green|there was money in my pocket].", "It's such a relief to just say \"I don't know\".",
    "You don't need a reason to go home.", "Whoever is reading this: I hope it works out.", "Work hard, sure. But who told you to skip lunch?",
    "Good people exist. One of them held the elevator for me this morning.", "It's official: I can't resist a discount.", "Everybody is still learning. Even the ones who sound very sure.",
    "Wish me luck, tomorrow is a big day.", "A real friend tells you there's chili between your teeth.", "It's fine to start from zero. Zero is a number too.",
    "Laughed until it hurt today. Thank you, {friend}.", "It doesn't have to be fast. Just don't stop.", "The signal went away and we started talking.", "Saturday is always shorter than Monday. Somebody should look into that.",
    "Today I forgive myself for forgetting a birthday. Happy birthday, {friend}. Two days ago.",
    "Dear body, you did well today. Thank you.", "One more day until the weekend. Hold on.",
  ].map((text): Story => ({ text, comments: [] })).concat({ text: "Is anyone still awake? Me too.", comments: ["Yes, and I don't know why", "Go to bed => You first"], hours: [22, 23] }),
};

/** People who practice their English, and those who help them. */
export const english: Topic = {
  tone: "warm", photos: ["coffee", "beach", "books", "city"], feelings: ["happy", "grateful", "excited"],
  comments: ["Love this!", "So true", "Where is this? => Near {city}, about an hour by motorbike", "Miss you, let's catch up soon => Yes please, coffee next week?", "Your English gets better every week", "Have fun!", "This made my day"],
  stories: [
    { text: "Practicing my English by writing one post a week. Topic of the week: my neighbor's rooster, who believes sunrise is at 2 a.m.", comments: ["The rooster needs a new calendar", "Haha, same rooster lives here", "Great progress, keep going!"], tone: "funny", photos: ["village"] },
    { text: "Three things I learned from my first solo trip: pack less, talk more, and always ask the old lady at the market where she eats.", comments: ["The last one is golden advice", "Where did you go? => A small town near {hometown}", "Adding this to my notes"], photos: ["market", "road"] },
    { text: "Slow morning, warm coffee, no plans. Highly recommended.", comments: ["Living the dream", "Five stars", "Save me a cup"], hours: [6, 11], photos: ["coffee"] },
    { text: "Our little reading club is turning one! We started with four people and a borrowed table. Now we need more chairs.", comments: ["Congrats! I'll bring a chair", "How do I join? => Just come on Saturday, no registration", "One year already, wow"], tone: "proud", photos: ["books"] },
    { text: "Got the scholarship. Still can't believe it. Mom cried, Dad pretended he had something in his eye.", comments: ["CONGRATULATIONS!", "So proud of you", "Dad's eye thing is universal"], tone: "proud", who: "student", photos: [] },
    { text: "The sea does not care about your inbox. Go outside.", comments: ["Printing this out", "My inbox disagrees", "Needed this today"], tone: "beautiful", photos: ["beach"] },
    { text: "Looking for a language buddy: I can help with Indonesian, you help me with English. Bad grammar welcome, snacks required.", comments: ["What kind of snacks? => Banana fritters, obviously", "I'm in!", "Can I join if I'm a complete beginner? => Of course"], tone: "plain", photos: [] },
  ],
};

/** Only used inside groups. */
export const groupTalk: Topic = {
  tone: "plain", photos: [], feelings: [],
  comments: ["Welcome!", "I'm here", "Okay, thanks for letting us know", "Just reading along for now", "Good rules", "Hi, greetings from {city} => Nice to meet you!"],
  stories: [
    { text: "Hi everyone, I'm {me} from {city}. I joined today, so be gentle. I've read the rules, I've read the old posts, and now I have a question: where do you usually meet?", comments: ["Welcome! Usually at the end of the month => Great, I'll be there next month", "Hi, greetings from {city}", "Ask us anything"], tone: "warm" },
    { text: "Quick poll: should the next meeting be on [Saturday afternoon|Sunday morning] or on a weeknight? Write your answer below, we'll announce the result on {day}.", comments: ["The weekend please", "Any morning, then we can have breakfast", "I'll go with the majority"] },
    { text: "Beginner's question, please don't laugh: if I want to start, what's the one thing I should buy first? I don't have much to spend.", comments: ["Nothing. Borrow first => That makes sense, thank you", "Come to a meeting, there's always someone with a spare", "We all asked that once"] },
    { text: "I've been reading here for a long time without saying anything. Today I'm brave enough to write: thank you, I've learned so much from all of you.", comments: ["There you are! Nice to meet you", "Now we want to hear your stories", "The other quiet ones: you can come out too"], tone: "warm" },
    { text: "Notes from the last meeting:\n\n- [Seventeen|Twenty-one] people came\n- We have enough money for [three|four] more months\n- Next time we meet around {place}\n- Whoever brought the {cake}: please do it again", comments: ["The last point is the important one", "Thanks for writing this down", "Who brought it? => {Friend}, and we all agree"] },
    { text: "With my job I can only join once a month. Is that all right? I feel a bit guilty just watching.", comments: ["Of course it is, nobody takes attendance => That's good to hear", "Same for me, two years now", "It's not about how often you come"] },
    { text: "What do you know now that you wish you had known when you started with this hobby? I'll begin: don't rush to buy the good equipment.", comments: ["Asking is quicker than guessing", "Breaks are part of practice", "Don't measure yourself against other people => That took me the longest"], tone: "warm" },
    { text: "This week's challenge: post something you think went wrong and tell us what you learned from it. The most honest one gets [a sticker|a coffee] from the admins.", comments: ["I have so much material", "Finally a contest I can win", "How long do we have? => Until {day} evening"], tone: "funny" },
    { text: "Looking for volunteers for next month's event: two people for [photos|food|the front desk]. You'll be paid in lunch and sincere gratitude.", comments: ["I'll help => Wonderful, you're on the list", "Count me in", "What's for lunch? It matters"], tone: "funny" },
  ],
};

/** What people write above a post they share. */
export const SHARE_TEXTS = [
  "Too good not to share.", "For anyone who needs this.", "Read it to the end.", "This is what we were talking about yesterday, {friend}.", "Please pass it on, maybe somebody in {city} can help.", "I agree with every word.",
  "Keeping this here so I don't lose it.", "This made me happy.", "Haha, this is us.", "", "", "A little story to warm up your day.", "For the family chat, which argues about this every week.", "Finally somebody wrote it down.", "Everyone at home has to read this.", "Look at this!",
];

/** Text-only stories. */
export const STORY_TEXTS = [
  "Happy {day}, everyone!", "On the road, wish us luck", "Any tips for an easy movie tonight?", "Rain again, back under the blanket", "Thank you for today", "Anyone going out for {snack}? Bring me some", "No work tomorrow!", "Halfway to the weekend",
  "Did you drink any water today?", "Quick question: coffee or tea?", "Happy birthday, {friend}!", "Going home, finally", "Long day, but a good one", "Practicing patience, do not disturb", "Taking orders until tonight", "See you in {city}",
];

export const REPLIES = ["True", "Haha yes", "Exactly, agreed", "Thank you!", "Okay", "Oh, I didn't know that", "Same here", "I hope so", "Of course!", "Noted, thanks", "Let's, one of these days", "You're funny", "Hahaha", "You're welcome", "Miss you, let's meet up", "I'll let you know", "Exactly", "High five", "Keep me posted", "You too, take care"] as const;
export const THANKS = ["Thank you so much", "Great, thanks for the info", "Okay, noted", "Oh nice, thanks", "Perfect", "Great, thank you", "Okay, I'll try that", "Yay, thanks"] as const;
