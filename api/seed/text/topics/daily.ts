import type { Topic } from "./topic.ts";

export const commuting: Topic = {
  tone: "plain", photos: ["train", "city", "road"], feelings: ["tired", "grateful"],
  comments: ["Hang in there, almost home", "I take that route too, maybe we've been in the same carriage", "What time do you leave? => A quarter past five. Ten minutes later and it's packed", "How long is it there and back? => Three hours on a good day", "Our daily test of character", "I switched to a bike and I'm a nicer person now"],
  stories: [
    { text: "The train was [packed|crawling and packed] {time}. The man next to me slept standing up and never once lost his balance. That isn't talent, that's years of experience.", comments: ["Commuter level: expert", "I can only do it sitting down", "Respect for that man"], tone: "funny", photos: ["train"] },
    { text: "Somebody dropped a wallet on the platform, with [a family photo and a student card|some shopping money and a prescription] inside. I gave it to the staff at {station} station, around seven. If you know whose it is, please tell them.", comments: ["Shared, hope they find it", "Thank you for being honest", "Any news? => The owner picked it up at noon, what a relief"], tone: "warm", hours: [7, 21] },
    { text: "It's only [twelve|nine] kilometers from my place in {city} to the office. Time needed: [an hour and a half|an hour and twenty minutes]. I know every banner on this road by heart.", comments: ["Which banner is the best? => The one selling fences, somebody really cared about that design", "You'd be faster on foot", "Same here, my playlist is on its third round"], tone: "funny", who: "worker", hours: [6, 20], photos: ["city", "road"] },
    { text: "Flat tire halfway to work, [in the rain|twenty minutes before I had to be there]. The man who fixed it wouldn't take a tip and gave me [a fritter|a cup of hot tea] instead. I was late, but in a good mood.", comments: ["There are always good people on the road", "Lucky that he was so close", "Was your boss angry? => She laughed, it's happened to her too"], tone: "warm", photos: ["road"] },
    { text: "Small tips if you're new to taking the train every day: stand near the door [that stays closed|by the stairs], wear your bag in front, and don't forget to get off. I'm serious about the last one, I went two stops too far.", comments: ["The last one is the most important", "Asleep or on your phone? => Both", "Noted, tomorrow is my first day => Good luck, you'll be used to it in a week"], tone: "funny", photos: ["train"] },
    { text: "Got off work early, the roads were [clear|empty] and it was still light outside. That hardly ever happens. It felt like finding money in an old pair of jeans.", comments: ["That's exactly what it feels like", "Enjoy it, who knows about tomorrow", "You did stop for fritters, right?"], hours: [15, 18], tone: "beautiful" },
  ],
};

export const work: Topic = {
  tone: "plain", photos: ["desk", "coffee"], feelings: ["tired", "excited", "grateful", "proud"],
  comments: ["Good luck, and take a break too", "I feel seen", "As long as they pay on time", "It's the same over here", "One thing at a time", "What do you do? => {Job}"],
  stories: [
    { text: "One-hour meeting that [could have been a message|ended with a plan for another meeting]. The snacks were good though, so we're even.", comments: ["Snacks decide how good a meeting is", "The most reliable outcome in the world", "I think we work at the same place"], tone: "funny", who: "worker", hours: [10, 18] },
    { text: "First day at the new job. I've [walked into the wrong room|called people by the wrong name] twice and made one lunch friend. Not bad for a start.", comments: ["Congrats, hope you like it there", "A lunch friend is a big deal", "Next week you'll know everybody => I hope so!"], tone: "warm", who: "worker", feelings: ["excited", "happy"] },
    { text: "[Five|Seven|Ten] years at the same place. When I started, the machines were the noisy part. Now it's the interns with all their questions, and I like being the one they ask.", comments: ["You taught me a lot back then, thank you", "That's a long time, congratulations", "Lucky interns"], tone: "proud", who: "worker" },
    { text: "Told my manager, \"I can't do it by tomorrow, but {day} works.\" The answer was \"okay\". What was I so afraid of all these years?", comments: ["I'm hanging this on my wall", "Still practicing this in the mirror", "Good boundaries, well done"], tone: "proud", who: "worker" },
    { text: "Working from home: laptop on the dining table, [the cat on the keyboard|a small person asking me to draw a dinosaur], and the neighbor drilling into the wall. I got things done. In a way.", comments: ["There's always a neighbor with a drill", "Did you draw the dinosaur? => Two of them", "How many emails did the cat send?"], tone: "funny", who: "worker", photos: ["desk", "cat"] },
    { text: "Laptop died with one page left to write. Thank goodness [I save every five minutes|there was a backup]. If you haven't saved your work yet, do it now. I'll wait.", comments: ["Saved mine just now", "You've woken up an old trauma", "Thanks for the reminder"], tone: "plain", photos: ["desk"] },
  ],
};

export const rain: Topic = {
  tone: "sad", photos: ["rain", "flood", "village"], feelings: ["sad", "tired", "grateful"],
  comments: ["It's been raining here all day too", "Be careful out there", "I hope it stops soon", "Look after each other", "Which area is this? => {City}, close to the river", "Tell us if you need help => Thank you so much, we're fine so far"],
  stories: [
    { text: "The water in our lane is [ankle-deep|halfway up my shins]. We moved the motorbike to higher ground and put everything electric on top of the wardrobe. Hoping it stops here. If your house is lower than ours and you need help carrying things, say so.", comments: ["Our second floor is empty, come over => Thank you, I hope we won't have to", "Turn the power off first, please", "Hope it goes down soon, thinking of you from {city}"], photos: ["flood"] },
    { text: "The laundry was [dry|nearly dry]. I turned my back for five minutes and it rained. The sky was watching me, I'm sure of it.", comments: ["The rain has our laundry schedule", "Third day in a row here", "Washing the same clothes twice => Three times now"], tone: "funny", photos: ["rain"] },
    { text: "Rain {time}, and I'm nine again: football on a muddy field, a telling-off at the door, and then [sweet tea|noodle soup]. Being scolded and dried with a towel at the same time.", comments: ["The towel part, I remember that exactly", "I miss those days", "Do kids still play in the rain? => Ours do, they just ran past"], tone: "warm", photos: ["rain"], feelings: ["loved", "grateful"] },
    { text: "Is there a better [sleeping pill|sound] than rain on a tin roof? And no work tomorrow. Good night, everyone.", comments: ["A tin roof makes all the difference", "Sleep well", "Check the leaky spot first => Two buckets are ready, haha"], tone: "beautiful", hours: [20, 23], photos: ["rain"], feelings: ["happy", "grateful"] },
    { text: "The kitchen at the community hall needs [rice and eggs|blankets for children and drinking water]. You can leave things with {friend} or bring them over yourself. It's our turn to cook tonight.", comments: ["I'll bring rice this afternoon => Thank you, we'll be here", "Can I give money instead? => Of course, we write everything down and share the list", "I'll help cook tomorrow"], tone: "sad", photos: ["flood", "meal"] },
  ],
};

export const neighborhood: Topic = {
  tone: "warm", photos: ["village", "market", "kites"], feelings: ["happy", "grateful"],
  comments: ["What a great bunch of neighbors", "I wish we had this where I live", "Which block is this? => Block five, next to the little mosque", "Lovely to see", "This makes me miss my village", "I'll come later and bring drinks => Great, see you then"],
  stories: [
    { text: "Clean-up day this {day}: the drains are clear, the guard post has a fresh coat of paint, and [the head of the block|a certain group of dads] spent more time on coffee than on sweeping. All is forgiven.", comments: ["Coffee is part of supervising", "Nice color => The moms picked it, of course", "Next year I'm in, promise"], tone: "funny", hours: [8, 17] },
    { text: "Our new neighbors came from {hometown} and brought a whole box of snacks for the lane. We answered with {dish}. I don't know their names yet but I know what they like to eat.", comments: ["The best way to get to know people", "A warm welcome to them!", "I hope they'll feel at home"], photos: ["village"] },
    { text: "Kites over the field behind our house this afternoon. One string snapped and ten kids went after it. I stayed on the side. In my head I was running too.", comments: ["Chasing a lost kite is a national sport", "You should have run", "This picture takes me back"], hours: [15, 18], photos: ["kites"], tone: "beautiful" },
    { text: "The little library in the guard post now has [a hundred and twenty|eighty] books, all given by neighbors. If you have children's books you no longer need, we'll come and get them.", comments: ["I have a box, can you come on Saturday? => We can, see you then", "What a great idea", "Do many people borrow? => The kids line up every afternoon"], tone: "proud", photos: ["books", "village"] },
    { text: "The neighbor's goat [got into our kitchen|ate the laundry] again. We held a meeting about it. The goat attended. No agreement so far.", comments: ["Where are the minutes?", "The goat has a right to vote", "First laugh of the day, thank you"], tone: "funny", photos: ["village"] },
  ],
};

export const homeProjects: Topic = {
  tone: "proud", photos: ["desk", "garden", "books"], feelings: ["proud", "tired", "happy"],
  comments: ["That looks so neat", "What did it cost? => Under two hundred thousand, the wood was second-hand", "Where did you learn this? => I asked a carpenter down the road, the rest was courage", "Can I order one? => Not yet, this one leans a little", "Please write down how you did it"],
  stories: [
    { text: "Made a bookshelf from [old pallets|boards left over from the renovation]. Two days of sanding, half a day of painting, and I've lost count of the hours I've spent looking at it.", comments: ["Looking at it is part of the job", "How many books can it take? => It's full and still standing", "What paint did you use? => Water-based, it doesn't smell"], photos: ["books"] },
    { text: "Painted the bedroom [light green|cream|pale blue]. It looked different in the can, it looks different on the wall, and by now I'm too fond of it to care.", comments: ["That's how it always goes", "It's a calming color", "Was one can enough? => Two, that wall was thirsty"], photos: ["desk"] },
    { text: "The porch light now switches itself on when it gets dark. I built it myself, after [one small short circuit|wiring it the wrong way round]. As {friend} said: let somebody who knows check it before you put it up.", comments: ["Did somebody check it? => Yes, our neighbor is an electrician", "Cool, where did you get the sensor?", "So useful when you come home late"], tone: "proud", photos: ["village"] },
    { text: "Cleaned out the shed. Found [a broken racket|an old radio], a photo album, and [three cables that belong to nothing|a key that fits no door]. Put everything back, you never know.", comments: ["\"You never know\" is how sheds get full", "Never throw away a cable, you'll need it the next day", "Show us the album"], tone: "funny", photos: ["books"] },
  ],
};

export const gadgets: Topic = {
  tone: "plain", photos: ["desk"], feelings: ["happy", "tired", "excited"],
  comments: ["Have you tried turning it off and on again?", "Mine did that once", "Take it to the repair shop near the campus, they're honest", "Back up your data before you do anything => Already did, good advice", "Tell us when you find out what it was"],
  stories: [
    { text: "My phone [fell into a bucket|went for a swim in the sink]. Spent the night in a bag of rice. Now the rice is wet and the phone is still dead. Does anyone know a good repair shop in {city}?", comments: ["Don't switch it on, take it there right away", "Did you cook the rice? => I didn't dare", "There's one near the market, quick and cheap => I'll go tomorrow, thanks"], tone: "sad", photos: [] },
    { text: "Taught [Dad|Mom|Grandma] how to make video calls. Now I get one every evening. I see the ceiling and hear a voice asking, \"Can you see me yet?\"", comments: ["I know my parents' ceiling very well too", "One day we'll miss that voice", "And a thumb over the camera => Every single time"], tone: "warm" },
    { text: "Learning to build a simple website for [my aunt's|my sister's|our neighbor's] shop. On a phone the buttons still wander all over the place, but you can find the address and the number to call. Step by step.", comments: ["Cool, what do you use? => Starting with the basics, just HTML and CSS", "The phone number is what counts", "I'm happy to test it for you"], tone: "proud" },
    { text: "The letter [A|R|E] on my laptop has stopped working. If I write anything strange this week, that's why. I pasted this together from old emails.", comments: ["Hng in thr => Not funny. Okay, a bit funny", "Get a cheap external keyboard for now", "The effort that went into this post"], tone: "funny" },
  ],
};
