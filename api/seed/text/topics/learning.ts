import type { Topic } from "./topic.ts";

export const school: Topic = {
  tone: "warm", photos: ["classroom", "books", "desk"], feelings: ["proud", "happy", "tired"],
  comments: ["Keep it up", "Such a patient teacher", "This takes me back to school", "What grade now? => Fourth, I can hardly believe it", "Smart kid, say hello from me"],
  stories: [
    { text: "A pupil asked me today, \"If the rain comes down, when does it go up?\" So the lesson about the water cycle turned into [the loudest one this year|the one they'll remember].", comments: ["That's a scientist in the making", "What did you say? => We drew it on the board together", "Kids ask the best questions"], tone: "warm", photos: ["classroom"], who: "worker" },
    { text: "Small reunion with my old class. The one who [always slept in class|never had a pen] is a teacher now. He says he finally understands how our teachers felt.", comments: ["Sweet justice", "I miss everybody, why didn't I know about this => Next year you have to come", "Somewhere our teacher is smiling"], tone: "funny", photos: ["classroom", "meal"] },
    { text: "The girl who never dared to stand in front of the class [read her own poem today|hosted the school show today]. Shaky at the start, loud and clear by the end. I was in the back row with something in my eye.", comments: ["Goosebumps", "Thank you for believing in them", "I hope she keeps going"], tone: "proud", photos: ["classroom"], who: "worker" },
    { text: "Our kid walked to school alone for the first time. It's only [three hundred meters|two streets]. I followed at a distance and pretended to buy vegetables.", comments: ["Every parent has done this", "Did you get caught? => Yes. A look over the shoulder and a wave", "And did you buy any vegetables?"], tone: "warm", who: "parent", hours: [6, 12], photos: ["village"] },
    { text: "Looking for [story books|school shoes, sizes 34 to 37] in good condition for the children at {place}. If you have some to give away, we're collecting until {day}.", comments: ["I have two pairs, where do I send them? => I'll message you the address", "Is it okay if they're a bit faded? => Yes, as long as they still hold together", "Passing this on"], tone: "plain", photos: ["books"] },
  ],
};

export const campus: Topic = {
  tone: "plain", photos: ["desk", "books", "coffee", "classroom"], feelings: ["tired", "excited", "proud"],
  comments: ["Keep going, graduation is waiting", "Slow is fine as long as you move", "What do you study? => {Major}", "My professor was just like that", "You can do this", "Dinner is on you when you pass => Instant noodles it is"],
  stories: [
    { text: "Revised chapter two for the [fourth|fifth] time. My supervisor left one comment: \"Better.\" I've been rereading it like a love letter.", comments: ["From a supervisor that's the highest praise there is", "Frame it", "Chapter three is next => Let me be happy for one day"], tone: "funny", who: "student" },
    { text: "I DEFENDED MY THESIS. Cold hands, no voice, but [I passed|I passed with small corrections]! Thank you to my mom, who texted me at dawn every single day: \"Have you eaten?\"", comments: ["CONGRATULATIONS", "So, so proud of you", "Now go to sleep => Twelve hours without a break", "Your mom must be so happy"], tone: "proud", who: "student", feelings: ["proud", "grateful"] },
    { text: "Study group for [statistics|English|chemistry], every {day} afternoon at the city library. Anyone can come and it's free, as long as you help each other.", comments: ["Can high school students join? => Sure, we have two already", "What time? => Four to six", "Finally something like this in {city}"], tone: "plain", photos: ["books"] },
    { text: "Group presentation. Six people in the group, [two|one and a half] did the work. The half changed the color of the title.", comments: ["Picking a color takes taste", "Every university has one of those", "Is their name on it? => Yes, in very small letters"], tone: "funny", who: "student", photos: ["desk"] },
    { text: "I mind a shop while I study, with my book open under the counter whenever it's quiet. Today a customer said, \"I used to do the same.\" She [teaches at a university|owns three shops] now.", comments: ["You're next", "The best kind of customer", "Respect. Take care of yourself too"], tone: "proud", who: "student", photos: ["books"] },
  ],
};

export const reading: Topic = {
  tone: "warm", photos: ["books", "coffee", "rain"], feelings: ["happy", "excited"],
  comments: ["Adding it to my list", "Can I borrow it when you're done? => Yes, if I get it back", "Is it long? => About three hundred pages, but they fly by", "I'm reading {book} right now", "My pile only ever gets bigger"],
  stories: [
    { text: "Just finished {book}. Three things stay with me: nobody in it is all bad, [it rains in every chapter|the food sounds delicious], and I went to bed at two.", comments: ["Bed at two is the best review there is", "Is the ending sad? => Warm, with one little sting", "I'll look for it at the library"] },
    { text: "Goal for this year: [twelve|twenty] books. So far I've read [four|seven], bought nine, and put one under a wobbly table.", comments: ["Which one is under the table? => An old dictionary, it's an important position", "Buying books and reading books are two separate hobbies", "You still have time"], tone: "funny" },
    { text: "Bedtime story. After two pages [I was the one asleep|their dad was asleep]. Woken up by a small voice: \"Go on. What happened to the mouse deer?\"", comments: ["So what happened to the mouse deer?", "Every night at our house", "One day you'll be the one who gets a story"], tone: "funny", who: "parent", hours: [19, 23] },
    { text: "The second-hand bookshop at {place} is closing because the owner is retiring. I bought [four|six] books, and in one of them was a letter from 1987. All it said was, \"I'll wait at the bus stop. Bring an umbrella.\"", comments: ["I hope they met", "Oh, I love this", "Did you keep the letter? => I put it back, it belongs in that book"], tone: "beautiful" },
  ],
};
