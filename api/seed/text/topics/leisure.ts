import type { Topic } from "./topic.ts";

export const football: Topic = {
  tone: "funny", photos: ["football"], feelings: ["excited", "tired", "proud"],
  comments: ["Are we playing next week? => Yes, and we need a goalkeeper", "How's the knee?", "I'll watch from the side, I'm too old for this", "What was the score? => We counted to five and then gave up", "Which field is that? => {Place}", "Great team, stick together"],
  stories: [
    { text: "{Team} won [3-2|2-1|4-3] in the last minute! {Friend} scored and the neighbors screamed the loudest. The field was all mud and nobody knows what color our socks used to be.", comments: ["That last goal was insane", "I've lost my voice", "Will you wash the socks or bury them? => They're soaking, we'll see how it goes"], tone: "proud", hours: [15, 22] },
    { text: "First football match after [a year|three years] off. My mind is twenty, my lungs are sixty. They took me off after ten minutes and people clapped.", comments: ["Ten minutes is a good score", "Warm up next time", "You'll walk like a robot tomorrow => It's already started"] },
    { text: "{Team} is looking for a [goalkeeper|left back]. You should be on time, never blame the field, and [chip in for the rent|have your own shoes]. We play every {day} evening.", comments: ["I can keep goal but I'm afraid of the ball => You're in, so are we", "Never blame the field? That's asking a lot", "Where do you play?"], tone: "plain" },
    { text: "Watched the kids from the football school train this morning. One of them stuffs his shoes with socks because they're too big, and he's still the fastest. Their coach says talent can wait, first you have to show up.", comments: ["What a good coach", "I hope somebody has shoes for him => Two people have written to me already, thank you", "Go, kids!"], tone: "warm", hours: [6, 12] },
    { text: "Watching the match together at [the guard post|{friend}'s place]. The screen is a bedsheet, the projector is borrowed, and the commentary comes from [four people at once|every dad in the street]. It's louder than the stadium.", comments: ["A bedsheet with flowers, so every player looks pretty", "Why did nobody tell me", "The best commentary is free"], hours: [18, 23], photos: ["village"] },
  ],
};

export const sports: Topic = {
  tone: "proud", photos: ["road", "village", "lake", "riceTerraces"], feelings: ["proud", "tired", "excited"],
  comments: ["You never skip a day", "Take me with you next time => Come, we meet at half past five", "Slow but steady", "That's quite a distance", "I've been planning to do this since last month", "Is the route okay for beginners? => Yes, it's all flat"],
  stories: [
    { text: "[5|7|10] km run this morning. The hard part wasn't the last kilometer, it was [getting out of bed|putting on my socks]. The sun was just up, the road was still wet, and the [vegetable seller|school caretaker] had already said good morning.", comments: ["Getting out of bed is half the race", "What pace? => Slow enough to chat", "That man works harder than all of us"], hours: [5, 10] },
    { text: "Rode to {place} with the cycling club. [Twelve|Eight] of us left and all of us arrived. Then my chain broke and my bike went home on the back of a truck. That still counts, right?", comments: ["It counts", "Is the chain fixed? => Yes, got a new one", "The truck is part of the adventure"], tone: "funny" },
    { text: "My first race. The plan was not to finish last. The result: [second from last|overtaken by a grandmother in a kebaya]. Plan worked, I'm delighted.", comments: ["What does that grandmother eat", "The medal is the same", "Next year third from last => Let's not get carried away"], tone: "funny" },
    { text: "Thirty days in a row of walking [half an hour|six thousand steps]. No big transformation. But now I know the name of every cat in this street.", comments: ["That is the transformation", "Who's your favorite? => {Cat}, the one on the fence", "I'm starting tomorrow, seriously"], tone: "warm", photos: ["village", "cat"] },
    { text: "Learning to swim at [thirty-two|forty]. Today I floated for ten seconds. My teacher clapped, and so did all the little kids in the next lane.", comments: ["It's never too late", "Ten seconds today, a minute tomorrow", "Good for you, I'm still scared of water => So was I, take it slowly"], tone: "proud", photos: ["lake"] },
  ],
};

export const hiking: Topic = {
  tone: "beautiful", photos: ["mountain", "waterfall", "lake", "road"], feelings: ["happy", "grateful", "tired"],
  comments: ["How's the trail, slippery? => A bit, after the second camp. Bring a stick", "Take your trash back down => Of course, two full bags", "It looks freezing up there", "When are you taking me along", "The view makes up for the climb", "Which day is quiet? => Tuesday or Wednesday"],
  stories: [
    { text: "Left at two in the morning and got to the top just as the sky turned [orange|pink]. Nobody said a word for ten minutes. Only the wind and [somebody opening a thermos|a lot of heavy breathing].", comments: ["You'll remember those ten minutes", "I can hear the wind from here", "How cold was it? => About seven degrees, I couldn't feel my fingers"] },
    { text: "The tent is up, there's a small fire, and the noodles are [almost ready|already gone]. We're going down tomorrow. I only get a signal on this one big rock, so forgive me if I'm slow to answer.", comments: ["That rock deserves a medal", "Rest well and stay warm", "Nothing beats noodles on a mountain"], hours: [16, 22], photos: ["mountain"] },
    { text: "This waterfall is [forty minutes|an hour] on foot from the last village. Our guide is sixty and wears flip-flops. We had expensive boots, and he had to keep waiting for us.", comments: ["Flip-flops win again", "Is the water cold? => Very. You're awake immediately", "Is there an entrance fee? => You give the village what you like"], photos: ["waterfall"], tone: "funny" },
    { text: "Didn't make it to the top because of [thick fog|a storm]. Walked down from the third camp with mixed feelings. The mountain will still be there. We're the ones who have to get home.", comments: ["That was the right call", "Getting home safely is the real summit", "Trying again next month? => Definitely, if the weather's good"], tone: "warm", photos: ["mountain"] },
  ],
};

export const music: Topic = {
  tone: "warm", photos: ["desk", "coffee", "village"], feelings: ["happy", "excited"],
  comments: ["Record it, we want to hear => As soon as it stops hurting", "When's your next show?", "What chords is it? => Just four: G, C, D, Em", "You have a nice voice", "Keep practicing, I can hear the difference"],
  stories: [
    { text: "My fingertips are hard, the neighbors know the song by heart, and I can finally change to [F|B minor] without stopping. It took [three months|ten weeks].", comments: ["F is where most guitar careers end", "Congratulations to you, and to the neighbors", "What's the next song?"], tone: "proud" },
    { text: "Played a small set at a café near {place}. [Eleven|Nine] people came and four of them were related to me. I've never had warmer applause.", comments: ["I'm not family and I thought it was good", "Everybody starts with eleven people", "Tell me earlier next time => I will, front row for you"], tone: "proud", hours: [19, 23], photos: ["coffee"] },
    { text: "Found [Dad's|my uncle's] old cassette in a cupboard. The tape was tangled, so I wound it back with a pen, and it plays! A bit crackly, but Dad started singing along from the kitchen.", comments: ["The pen trick never fails", "Singing from the kitchen, I love that", "Look after that tape"], tone: "warm", photos: [] },
    { text: "Looking for people to make music with in {city}. We have a guitar and [a cajon|a keyboard], but nobody has the nerve to sing. You don't have to be good, just [not shy|willing to practice].", comments: ["I'll sing, but you live with the results => Deal", "Do you have somewhere to practice? => Our garage, the neighbors said yes", "Interesting, maybe I'll join"], tone: "plain" },
  ],
};

export const photography: Topic = {
  tone: "beautiful", photos: ["beach", "city", "lake", "flowers", "riceTerraces", "train", "kites"], feelings: ["happy", "grateful"],
  comments: ["Beautiful colors", "What camera is that? => Just my phone, and a lot of waiting for the light", "Can I use this as my wallpaper? => Please do", "I like how you framed it", "Where is this? => {Place}", "This calms me down"],
  stories: [
    { text: "Pulled over for this sky. Ten minutes late, zero regrets.", comments: ["Good reason to stop", "The sky never asks you to wait, but it's worth it", "Ten minutes well spent"], photos: ["road", "riceTerraces", "lake"], hours: [16, 19] },
    { text: "The city after rain: twice as many lights, because the street has them too.", comments: ["The words are as good as the photo", "My favorite time in the city", "Puddles are underrated"], photos: ["city"], hours: [18, 23] },
    { text: "Practiced taking pictures early this morning. [Twenty|Thirty] shots and one that [is any good|isn't blurry]. I've been smiling about that one for hours.", comments: ["One good one is enough", "That's how you learn", "Post the blurry ones too"], hours: [6, 13], photos: ["riceTerraces", "flowers", "lake"], tone: "proud" },
    { text: "All the flowers by our front door opened in one night. They didn't tell anybody, so I'm telling you.", comments: ["Thank you for the announcement", "What a color", "What are they? => Frangipani, Mom says, from a neighbor's cutting"], photos: ["flowers"] },
    { text: "From the train window, {time}. The glass is dirty but the rice fields don't mind.", comments: ["Rice fields never mind, they just look good", "Which line? => Towards {hometown}, sit on the left", "Window seat, always"], photos: ["train", "riceTerraces"], hours: [6, 18] },
  ],
};
