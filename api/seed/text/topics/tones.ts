import type { ReactionKind } from "rukun-contract";
import type { Tone } from "./topic.ts";

/** Comments that fit any post of that tone. */
export const TONE_COMMENTS: Record<Tone, readonly string[]> = {
  warm: ["This is so nice to read", "Smiling at my phone", "Thank you for telling us", "I hope all your days are like this", "So happy for you", "❤️", "How sweet", "That did me good", "More stories like this please", "🥰🥰", "This reminds me of home", "My heart", "I love everything about this", "I read it twice", "🤗"],
  funny: ["Hahaha", "I laughed so loud that people looked", "😂😂😂", "Stop, my stomach hurts", "Only you", "Not me laughing at this on the bus", "LOL", "Too real", "Just what I needed this morning", "🤣", "How does this always happen to you", "Sending this to the family chat", "I can't", "Funny, but also poor you", "Tell this one at my wedding"],
  sad: ["Stay strong", "Hugs from here", "So sorry to hear this", "Hang in there", "I hope it gets better soon", "🙏", "Tell me if you need anything", "You're in my prayers", "Thinking of you", "Please don't be shy to ask for help", "🤲", "We're here if you want to talk", "Hoping for good news soon"],
  proud: ["Congratulations!", "So cool", "Proud of you", "👏👏👏", "All that work paid off", "Great, keep going", "Amazing", "You're my role model", "Wow, well done", "This is inspiring", "I saw how hard you worked for this", "Onwards!", "🔥", "That's not easy, respect", "Oh wow, congratulations"],
  tasty: ["Hungry", "Seeing this at this hour is cruel", "🤤", "Off to see what's in the kitchen", "Yum", "It's gone in one minute", "I want some", "That needs crackers", "Extra rice for me", "My mouth is watering", "The diet starts tomorrow", "I can smell it from here", "Call me when you cook this again"],
  beautiful: ["Beautiful", "Wow, just wow", "😍", "Like a painting", "I want to go there", "So peaceful", "Stunning", "We live in a beautiful country", "Saving this for my next holiday", "Wow", "Peace", "The light is perfect", "I could stay there all day"],
  plain: ["Following", "Here for the comments", "I hope you get an answer soon", "Pushing this up", "👍", "Useful, thanks", "I'd like to know too", "Thanks for the info", "Is it okay if I share this?", "I'll tell you if I hear anything", "Ask {friend}, that's usually a good idea", "Okay, noted"],
};
/** Short remarks that fit almost anything. */
export const ANY_COMMENTS = [
  "Take care!", "Haven't seen you in ages, how are you? => I'm good! Let's meet one of these days", "Come and visit us in {city}", "Here!", "Agreed", "There you go", "Love it", "{Friend}, look", "Tell us more some time", "{Friend} has to see this", "Greetings from {city}", "First thing I see when I open this", "True", "Nice!", "Hehe", "😊", "🙌", "You've got this",
  "Waiting for part two", "How did I miss this", "Well, well", "Just joining in", "Finally, a post from you", "Say hello to the family", "Not bad at all", "Ohh", "Top!", "Cool", "Alright", "Yes!", "Don't change", "When are you coming back here? => Next month, I hope", "Thumbs up from me", "Nice", "Keep going", "I'm on your side", "Hope you're well", "Aww, lovely", "I didn't expect that", "You never know",
] as const;

/** A last sentence some people add. */
export const TONE_CLOSINGS: Record<Tone, readonly string[]> = {
  warm: ["Hope you're having a good day too.", "That's all. I just wanted to tell somebody.", "Greetings from {city}.", "Do you have a story like that?", "Stay well, all of you.", "Writing it down here so I don't forget."],
  funny: ["That's the news for {day}.", "Don't try this at home.", "Thank you for your attention.", "Anybody else?", "{Friend}, don't laugh."],
  sad: ["Please keep us in your thoughts.", "Look after yourselves.", "Call the people who live far away, they might be worried too.", "Thanks for reading."],
  proud: ["One step at a time.", "Thanks to everybody who helped.", "Tomorrow we go on.", "I'm allowed to be a little proud, right?", "{Friend}, this is thanks to you too.", "If I can do it, so can you."],
  tasty: ["What are you eating this {day}?", "Who's joining us?", "Next time I'm making more.", "The diet starts Monday.", "Hot rice is not optional.", "Sorry if you're hungry."],
  beautiful: ["See you again, {hometown}.", "I wanted to stay longer.", "I hope you get to see this one day.", "No filter, it really looks like that.", "Went home with a lighter head."],
  plain: ["Thanks in advance.", "Let me know what you think.", "If you know, write it in the comments.", "Any help is welcome.", "You can also send me a message."],
};

export const TONE_REACTIONS: Record<Tone, readonly (readonly [ReactionKind, number])[]> = {
  warm: [["like", 45], ["love", 38], ["care", 12], ["haha", 3], ["wow", 2]],
  funny: [["haha", 62], ["like", 28], ["love", 8], ["wow", 2]],
  sad: [["sad", 42], ["care", 34], ["like", 20], ["love", 4]],
  proud: [["love", 36], ["like", 46], ["wow", 14], ["care", 4]],
  tasty: [["like", 48], ["love", 32], ["wow", 17], ["haha", 3]],
  beautiful: [["love", 44], ["like", 34], ["wow", 22]],
  plain: [["like", 86], ["love", 7], ["care", 5], ["wow", 1], ["angry", 1]],
};
