import type { Topic } from "./topic.ts";

export const family: Topic = {
  tone: "warm", photos: ["village", "meal", "kites", "cake"], feelings: ["loved", "grateful", "happy"],
  comments: ["All the best to the whole family", "Say hi to your mom => I will, she'll like that", "This is so sweet", "They grow up so fast", "Hugs from far away", "Now I'm homesick"],
  stories: [
    { text: "{Child} ([four|five] years old) asked me where the moon sleeps during the day. I said, \"On the other side of the world.\" Long silence. Then: \"[Who with?|I hope it has a soft bed.]\"", comments: ["That's the softest thing I've read today", "Write it all down for later => We've filled a whole notebook", "Now I'm wondering too"], who: "parent", photos: ["kites"] },
    { text: "Mom has discovered emoji. She just told me the neighbor is ill, with [three party poppers|a face crying with laughter]. I explained. She sent a thumbs up.", comments: ["Mine puts a red rose behind everything", "Thumbs up, case closed", "I hope the neighbor gets better => Much better already, thank you"], tone: "funny", photos: [] },
    { text: "All six of us at the table for the first time in [a year|ages]. The table is too small, the chairs are the neighbor's, and everyone talks at once. Nobody is listening and everybody is happy.", comments: ["You can't buy that kind of noise", "There are always borrowed chairs", "Hold on to evenings like this"], hours: [18, 23], photos: ["meal"] },
    { text: "Our youngest can finally [ride a bike without training wheels|tie her own shoelaces]. Fell over three times, got up four times, and then asked for ice cream as payment.", comments: ["That's a fair price", "Clever girl", "What flavor? => Chocolate, half of it is on the floor"], tone: "proud", who: "parent" },
    { text: "My little brother moved to {hometown} for work. The house is [quiet|far too tidy] now. I still clean his room every {day}, just in case he turns up.", comments: ["You're a good sibling", "He misses you too, believe me", "Send food, he'll understand => Two boxes so far"], tone: "sad", photos: ["train"] },
    { text: "My grandparents have been married for [fifty-two|forty-eight] years. We asked them for the secret. Grandpa said, \"Patience.\" Grandma said, \"He pretends not to hear me.\"", comments: ["And there's the real secret", "Here's to many more years", "That's what I want one day"], tone: "funny", photos: ["cake", "flowers"] },
  ],
};

export const cats: Topic = {
  tone: "funny", photos: ["cat"], feelings: ["happy", "loved"],
  comments: ["That face!", "What's the name? => {Cat}, and no, it never listens", "So round, so healthy", "It's the cat's house, you just live there", "Can I adopt? => No chance, this one runs the family", "Please scratch those ears for me", "Mine is exactly the same"],
  stories: [
    { text: "Bought {cat} a [soft|very expensive] bed. {Cat} sleeps in the box it came in.", comments: ["The box always wins", "I knew it after the first sentence", "Use the bed yourself => I tried, it really is soft"] },
    { text: "The stray who often eats on our porch came by {time} with [three|two] kittens. Introduced them one by one, then all of them sat down and waited. I think we're a restaurant now.", comments: ["You've been trusted with the children, that's an honor", "Open twenty-four hours", "Do you need any food for them? => We have enough for now, thank you"], tone: "warm" },
    { text: "Lost: [ginger|gray|calico] cat, short tail, answers to {cat} when there's food, last seen around {place}. Loves fish, slightly grumpy. If you see this cat, please send me a message.", comments: ["Shared in our neighborhood group", "I saw one like that near the mosque this morning => On my way, thank you!", "Come home soon, little one"], tone: "sad", feelings: ["sad"] },
    { text: "{Cat} IS HOME. A little thinner, a lot dirtier, not sorry at all. Thank you to everybody who helped looking.", comments: ["Thank goodness!", "That was a holiday, no questions please", "What a relief, I kept thinking about it"], tone: "warm", feelings: ["happy", "grateful"] },
    { text: "Video call at work. {Cat} sat down right in front of the camera with its back to everyone. My manager said, \"Okay. Any other comments?\"", comments: ["That was a very clear comment", "The most honest person in the meeting", "Promote that cat"], who: "worker", hours: [9, 18], photos: ["cat", "desk"] },
    { text: "Dad, one year ago: \"No cats in this house.\" Dad today: [feeding|carrying] {cat} while watching the news. Nobody dares to mention it.", comments: ["It happens to every dad", "Don't mention it, he'll be embarrassed", "The ones who say no the loudest"], tone: "warm" },
  ],
};

export const celebration: Topic = {
  tone: "warm", photos: ["cake", "meal", "flowers"], feelings: ["happy", "loved", "grateful"],
  comments: ["Congratulations!", "So happy for you", "All the best for what comes next", "Where is that cake from? => A neighbor made it, I'll send you her number", "Sorry I couldn't be there, thinking of you => Thank you, that means a lot", "To many more years"],
  stories: [
    { text: "Thank you for all the birthday wishes. One year older, a bit more [back pain|gray hair], and hopefully more [sense|patience] too. I haven't answered everyone yet but I've read every word.", comments: ["Happy birthday! You owe us dinner", "You get better every year", "Stay healthy, my friend"], photos: ["cake"] },
    { text: "Small surprise at the office: a cake, candles that wouldn't go out, and [{friend}, who had told me everything|a song in at least five keys]. Pretending to be surprised is harder than it looks.", comments: ["I told you nothing, it just slipped out => You said, \"Don't go anywhere at three\"", "Happy birthday!", "Your acting was all right"], tone: "funny", who: "worker", photos: ["cake"] },
    { text: "{Friend} got married today. We shared a desk, we skipped class together, and today I was the witness. Those weren't tears, I was sweating. Please write that down.", comments: ["Noted: sweaty eyes", "All the best to the two of them", "And when is it your turn? => Sorry, the line is breaking up"], tone: "warm", photos: ["flowers", "meal"] },
    { text: "[Our little group|Our little food stall] is [three|five] years old today. We started with [two tables|more courage than money] and now we have [regulars|ten tables]. Free iced tea until it runs out.", comments: ["Coming for the iced tea", "May it get busier every year", "I was your first customer, remember? => How could I forget"], tone: "proud", photos: ["cake", "meal"] },
  ],
};

export const smallBusiness: Topic = {
  tone: "proud", photos: ["market", "meal", "desk", "cake"], feelings: ["proud", "grateful", "excited"],
  comments: ["Hope you sell out", "Do you ship to other cities? => Yes, they're packed well", "Two for me, same address => Got it, they go out tomorrow morning", "Sharing this at the office", "The new packaging looks great", "Is there a price for larger orders? => Yes, from a dozen up"],
  stories: [
    { text: "[One hundred|Two hundred] boxes of {cake} for an event on {day}. In the kitchen since three in the morning, the whole family on the payroll, paid in [burnt pieces|lunch]. We made it on time.", comments: ["Family makes the best staff", "Any burnt ones left? => They were the first to go", "You deserve every order"], photos: ["cake", "meal"] },
    { text: "First day with our own stall at {place}. Sold [four|seven], two of them to our neighbors. That's fine. This morning it was zero.", comments: ["That's infinite growth", "I'll come by tomorrow => Great, I'll keep one for you", "You've done the hardest part, which is starting"], photos: ["market"] },
    { text: "To everyone who asks for the price and then disappears: it's okay. I [still like you|will wait]. There's still {cake}.", comments: ["That was me, sorry, I'd like to order => You came back!", "The patience of people who sell online", "Haha, fine, one for me"], tone: "funny", photos: ["cake"] },
    { text: "Started writing down what comes in and what goes out. Turns out all my profit went to [delivery costs I never counted|snacks for myself]. This month looks better. I'm slowly becoming a real shopkeeper.", comments: ["Keeping books is half the business", "On paper or in an app? => A notebook, as long as I do it every day", "The snacks were research"], tone: "plain", photos: ["desk"] },
    { text: "One lady has bought [three packs|one pack] from us every {day} for two years. Today she told us she's moving to {hometown}. We gave her a full bag for the road and didn't let her pay.", comments: ["That's more than a customer", "I bet she cried a little", "No big store can do that"], tone: "warm", photos: ["market"] },
  ],
};
