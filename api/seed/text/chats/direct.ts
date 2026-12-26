/**
 * Conversations between A and B, one message per line. Templates as in topic.ts; the same "{word}" keeps its value through the chat.
 * "(photo: scene)" sends a generated picture along with the text.
 */
export const DIRECT_CHATS: readonly string[] = [
`A: Are we still going to [the market|{friend}'s place] on {day}?
B: Of course
B: What time?
A: [Eight|Nine], let's not be too late
B: I'll pick you up
A: Great, I'll wait at the corner
B: Bring an umbrella, it looks like rain
A: Good thinking, thanks`,
`A: Did you get what I sent over yesterday?
B: Which one do you mean
A: The brown box, with {cake} in it
B: OH that was you
B: They're gone 😂
A: Already??
B: The whole house was fighting over them
A: Haha okay, I'll make you more
B: I'll be very patient`,
`A: Do you still have that [drill|ladder|big screwdriver]?
B: Yes, why?
A: Can I borrow it, my shelf came off the wall
B: Sure, I'm home until the evening
A: I'll be there in half an hour
B: Okay, stay for coffee
A: That was the plan all along
B: I knew it`,
`A (student): Is your part of the group project done?
B: Half of it
A: It's due tomorrow
B: I know I know, I'll finish tonight
A: Need help?
B: I don't get the charts
A: Send me the numbers, I'll do them
B: You're saving my life
B: I'll buy you {snack}
A: I have that in writing now`,
`A: (photo: cat) Look at this
B: Oh no, {cat} 😂
B: Isn't that the new pillow?
A: Bought it yesterday
A: It's not mine anymore
B: So you're on the floor now
A: I've been on the floor for years
B: When can I come over?
A: Any time, guests with fish are always welcome`,
`A: What time is the train tomorrow?
B: [Quarter past six|Ten to seven]
A: Which carriage?
B: Three, window seat
A: Sneaky
B: First come, first served
A: We swap halfway
B: Fine, if you bring the food
A: Deal, I'll make {dish}
B: Then you can have the window the whole way`,
`A: How was the interview?
B: Just walked out
A: And??
B: I was so nervous but I think it went well
B: They were really nice
A: That's a good sign
B: They'll let me know next week
A: Fingers crossed
B: Thank you, practicing with you helped so much
A: That was all you`,
`A: Is it raining at your place?
B: Pouring since [three|four]
B: The drain in front is almost full
A: Did you move the motorbike?
B: Yes, now we're lifting the carpets
A: Tell me if you need help, I can come over
B: Thanks, we're okay for now
A: Okay, keep your phone on
B: Yep, it's fully charged`,
`A: Can I have your recipe for {dish}?
B: Sure, but I never measure anything
A: Roughly is fine
B: Eight shallots, four cloves of garlic, chili as much as you like
B: Fry it all until it smells good, the coconut milk goes in last
A: And the heat?
B: Low, and don't walk off to watch TV
A: How did you know
B: Bitter experience
A: Okay I'll try it on {day} and send you a picture`,
`A: Happy birthday! 🎉
B: Aaah thank you
B: You're the first one
A: I set an alarm
B: Really? That's so sweet
A: I hope you have a great year
B: Thank you thank you
A: So when are we celebrating?
B: Ah, there it is
A: Hahaha {snack} is enough for me`,
`A: Did you book the field?
B: Yes, {day} at eight
A: How many are we missing?
B: Two, and a goalkeeper
A: {Friend} can come
B: Great, and the goalkeeper?
A: You
B: Why is it always me
A: You were good last time, you only let in five
B: Is that a compliment`,
`A: I saw the thing you're selling, is it still there?
B: Still here, do you want it?
A: Yes, could you go down a little?
B: For you, okay
A: What shape is it in?
B: Good, one small scratch at the back
A: That's fine
A: I'll come and get it tomorrow afternoon
B: I'll keep it for you, don't change your mind
A: It's in my calendar`,
`A: What are you doing?
B: Lying down
A: Same
B: Look at us, so productive
A: Do you want to watch something tonight?
B: What kind of movie?
A: Something funny, my head is full
B: Yes please
B: I'll bring snacks
A: I'll bring nothing but I'll make room on the couch`,
`A: (photo: mountain) Made it
B: WOW
B: How long did it take?
A: Six hours, one of them was just sitting down
B: Is it cold?
A: So cold, I can hardly type
B: Careful on the way down
A: We're going down tomorrow morning
B: Text me when you're back
A: I will`,
`A: How's your mom?
B: Better, she's eating again
A: Oh good
A: I kept thinking about it since yesterday
B: Thank you, she asked about you too
A: Can I come and see her on Saturday?
B: Please do, she'd love that
A: What should I bring?
B: Nothing, just come
A: Mung bean porridge then, she likes that
B: I can't believe you remember`,
`A: Can you check order number [17|24|31]?
B: The one for {city}?
A: Yes, they keep asking me
B: I sent it this morning
B: Give me a second, I'll take a picture of the receipt
A: Great thanks
B: Was that two or three pieces?
A: Three, one of them is a gift
B: Then it's all in there
A: You're the best`,
`A: I'm not done with your book yet, can I keep it for another week?
B: Sure, take your time
B: Where are you?
A: The part where the lighthouse goes dark
B: Ohhh that part
A: Don't tell me anything
B: I'm only going to say: get some tissues
A: THAT IS TELLING ME SOMETHING
B: Hahaha sorry`,
`A: What time is the meeting tomorrow?
B: They moved it to ten
A: Good, my report is still a mess
B: Which part?
A: The table on page four
B: Send it to me, I'll help
A: Thank you so much
B: No problem, just remind me to bring the cable tomorrow
A: Okay, wrote it down`,
`A: Remember the {snack} place next to our school?
B: Of course, we were there every day
A: I just walked past, it's still open
B: NO WAY
A: He asked how you are
B: He still knows our faces?
A: He also asked who never paid
B: You
A: You
B: Okay, let's go there and pay together`,
`A: My plant is dying again 😢
B: Send me a picture
A: (photo: garden) The one on the left
B: That's too much water I think
A: But I was being nice to it
B: Be a little less nice, every other day is enough
A: Okay
B: And cut off the yellow leaves
A: Yes, doctor
B: You can pay me in chilies`,
`A: When are you going home?
B: End of the month I think
A: How?
B: By train if I get a ticket
A: Can I come with you, I'm going too
B: Yes! Somebody to talk to
A: You talk, I sleep
B: As always
A: I'll check the tickets tonight
B: Okay tell me what they cost`,
`A: I'm lost
B: Where are you?
A: If I knew that I wouldn't be lost
B: What do you see?
A: A green mosque, a man fixing tires, chickens
B: Ah that's near {place}
B: Go straight to the traffic light, then left
A: Okay walking
A: Got it! Is that you in the sarong?
B: Yes, hurry, the rice is getting cold`,
`A (parent): First day of school today
B: Aww! Any tears?
A: Only mine
B: Hahaha I knew it
A: I got a quick wave and that was it
B: That's a good sign
A: I know, I'm the one who isn't ready
B: You'll get used to it
A: Thanks for listening to me at this hour`,
`A: My motorbike won't start
B: Is there fuel in it?
A: Yes
B: Battery?
A: No idea
B: Try the kick start
A: ...
A: It's running
B: That's one coffee please
A: Cheapest garage in {city}`,
`A: Do you know a good [electrician|plumber|roofer]?
B: Yes, he always does ours, very honest
A: Can I have his number?
B: One second, looking for it
B: Say it's from me, then he usually comes quickly
A: What does he charge, roughly?
B: Last time it was a hundred and fifty with materials
A: Oh that's not bad
A: Thank you so much
B: Any time, hope it's fixed soon`,
`A: (photo: beach) You should be here
B: That's mean, I'm in a meeting
A: There's a really nice breeze
B: Please stop
A: And fresh coconuts
B: I'm blocking you
A: What should I bring you?
B: ...okay, not blocking you
B: Two bags of fish crackers
A: As you wish, your majesty`,
`A: Have you been running again?
B: This morning, 3 km
A: Wow, yesterday you said 1
B: I started talking to an old man and forgot to stop
A: That's the best trick there is
B: Come with me on Sunday
A: What time?
B: Half past five
A: ...in the afternoon?
B: MORNING
A: Let me think about it`,
`A: Sorry I was a bit short with you yesterday
B: It's okay, I know you were tired
A: I still feel bad about it
B: I'd already forgotten
A: You're too kind
B: Just tell me next time when things are hard
A: I will, thank you
B: Shall we have dinner together?
A: Yes please`,
`A: How was your first day at work?
B: Good! Tired but good
A: Nice people?
B: Very. One of them is also from {city}
A: No way
B: We talked about {snack} for twenty minutes
A: So you worked for how long?
B: Let's not talk about that 😂
A: Proud of you
B: Thank you, dinner on Friday?
A: Yes please`,
`A: Can we borrow your projector on {day}?
B: Sure, what for?
A: Movie night for the kids in our street
B: Oh fun, what's the screen?
A: A bedsheet
B: A classic
A: You should come too
B: I will, somebody has to press the buttons
A: We start at seven, when it's dark
B: Great, I'll bring the long cable`,
`A: Where do I get good coffee in {city}?
B: Busy place or quiet place?
A: Quiet, I want to read
B: Try the one near {place}, it's down a little alley
A: Do they open early?
B: At eight
B: Get the black one, not the milk one
A: What's wrong with the milk one?
B: Way too sweet, trust me
A: Okay, I'll listen to the expert`,
`A: How did your defense go???
B (student): I PASSED
A: AAAAA CONGRATULATIONS
B: My hands are still shaking
A: Any corrections?
B: A few, two weeks should be enough
A: You're amazing
B: Thank you for staying up with me until two
A: All I did was send stickers
B: Those stickers did a lot`,
`A: Have you seen my wallet? I think I left it at your place
B: One second, looking
B: What color?
A: Dark brown
B: Found it, under the seat cushion
A: Oh thank goodness
A: There's only twenty thousand in it anyway
B: Eighteen now
A: Hey
B: Storage fee 😂
A: I'll come and get it tomorrow`,
`A: Let's do something small for {friend}, before the move
B: Yes, when?
A: {Day} evening at my place
B: I'll take care of the food
A: I'll invite the others
B: Is it a surprise?
A: Yes, so not a word to anyone
B: Why are you saying that to me
A: Who told everybody last year
B: Okay, I'll keep quiet this time`,
];
