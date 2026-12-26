import type { Topic } from "./topic.ts";

export const gardening: Topic = {
  tone: "proud", photos: ["garden", "flowers"], feelings: ["happy", "proud"],
  comments: ["Look at it grow", "What do you feed it? => Kitchen compost, onion skins and coffee grounds", "Can I have a cutting? => Come and get one, they're fighting for space", "Mine always die", "How often do you water? => Every morning, and in the evening when it's very hot", "Some people just have the hands for it"],
  stories: [
    { text: "First [chili|tomato|strawberry] harvest from the pots on our [porch|roof]. [Seven|Eleven] in total. Shared among the family that's one and a half each, plus a lot of pride.", comments: ["You never forget the first harvest", "The pride is the best part", "From seed or did you buy plants? => Seeds left over from cooking"], photos: ["garden"] },
    { text: "All the leaves on my {plant} are turning yellow. Too much water, not enough sun, or [did I not talk to it enough|is the soil just tired]? Please help, gardeners with more experience.", comments: ["Check the hole under the pot, it may be blocked => It was! Full of water, thank you", "Move it to where it gets the morning sun", "Cut off the yellow ones so it can grow new leaves"], tone: "plain" },
    { text: "Good trade this morning: one of my {plant} seedlings for [a bunch of basil|a papaya seedling]. No money involved and we both think we won.", comments: ["Best economy there is", "I have pothos, want to swap? => Yes! When can you come over?", "I want neighbors like that"], tone: "warm", hours: [6, 14] },
    { text: "The mango tree that [Grandpa|Dad] planted when I was born is heavy with fruit this year. The whole street has had some and there are still two buckets left. They're by the gate, help yourself.", comments: ["I took two, thank you", "A tree the same age as you, that's special", "They're good pickled too => Good idea, I'll try that tonight"], tone: "warm", photos: ["garden", "village"] },
    { text: "The school garden, run by the children: water spinach, amaranth, and one pot with [a stone that is said to be growing|a candy somebody planted in secret]. We water all of it.", comments: ["Of course you water all of it", "Let us know when the stone flowers", "Never tell them"], tone: "funny", photos: ["garden"] },
  ],
};

export const farming: Topic = {
  tone: "warm", photos: ["riceTerraces", "market", "kites"], feelings: ["grateful", "tired", "proud"],
  comments: ["I hope you get a good price", "Stay healthy, all you farmers", "How much did you harvest? => We haven't weighed it yet, but more than last season", "I miss the smell of rice fields", "Tell me when it's ready, I'd like to buy from you => Sure, straight from the field is cheaper"],
  stories: [
    { text: "Back in {hometown} just as the rice is turning yellow. Birds, water, and [Dad shouting at the birds|the neighbor's motorbike]. One week here lasts me a year.", comments: ["Breathe some of that air for me", "Say hello to everyone at home", "When are you back in the city? => {Day}, unless I change my mind"], tone: "beautiful" },
    { text: "Our corn is ready, straight from the field in {hometown}. Sweet, picked this morning. You can buy a sack, and you can also buy two.", comments: ["Do you send to {city}? => Yes, a truck leaves every Wednesday", "Two is fine too, now that's service", "A sack for me please"], tone: "plain", photos: ["riceTerraces", "market"] },
    { text: "Grandpa says a farmer [learns patience from the soil|makes a bet with the sky every season]. This year the sky was kind. The rain came right on time.", comments: ["Grandpa is always right", "I needed to hear that", "So glad for you"], feelings: ["grateful"] },
    { text: "[Twenty|Thirty] ducks crossed the village road in perfect order. Motorbikes, cars, and one truck waited. Nobody honked.", comments: ["Better traffic manners than ours", "Give the one in front a medal", "This made my morning"], tone: "funny", photos: ["riceTerraces", "road"] },
  ],
};

export const sea: Topic = {
  tone: "beautiful", photos: ["beach", "lake"], feelings: ["happy", "grateful"],
  comments: ["The water is so calm", "What did you catch? => Two snappers, the rest is stories", "I miss the beach", "How do you get there? => Take the southern road, three hours from {city}", "Watch out for the waves", "Bring us something back"],
  stories: [
    { text: "Went fishing from [before dawn|five] until noon. The catch: [two small fish|one fish and one sandal]. I came home happy and my family [bought fish at the market|laughed at me].", comments: ["Is there a second sandal?", "Did you let the small ones go? => Yes, they can come back when they're bigger", "Nobody goes for the fish anyway"], tone: "funny", hours: [11, 20] },
    { text: "Feet in the sand, no idea where my sandals are, phone almost dead. If you don't hear from me before {day}, [I'm fine|I'm very happy].", comments: ["Just switch the phone off", "I'm jealous in a peaceful way", "Did you find the sandals? => One of them"], photos: ["beach"] },
    { text: "{Friend}'s boat has a fresh coat of paint, [red and white|sky blue], and it's named after the youngest in the family. Tomorrow it goes out for the first time after [two months|a month] on land.", comments: ["May it always come home safely", "A good name for a boat", "I hope the nets come back full"], tone: "warm", photos: ["beach", "lake"] },
    { text: "Rowing slowly across the lake before the mist lifts. All you hear is the water and a bird somewhere. {City}, you're lovely in the morning.", comments: ["It looks like a painting", "Is it expensive to rent a boat? => Twenty-five thousand for as long as you like", "How long does the mist stay? => It's gone by seven"], hours: [6, 10], photos: ["lake"] },
  ],
};

export const travel: Topic = {
  tone: "beautiful", photos: ["beach", "road", "mountain", "train", "waterfall", "city"], feelings: ["excited", "happy", "grateful"],
  comments: ["What did it cost altogether? => Less than a million, I stayed with a friend", "Can you write down the route? => I will, it's a long story", "Have a good trip and be careful", "We want pictures", "What should I eat there? => {Snack}, near the square", "I'm at home and enjoying this with you"],
  stories: [
    { text: "Three days in {hometown} without seeing a single famous place. We just [walked around the morning market|sat at the harbor] and talked to whoever felt like talking. Best trip of the year.", comments: ["That's how I like to travel too", "Who did you like best? => A fisherman who knows all the stars by name", "I'm doing it like this next year"], photos: ["market", "beach", "village"] },
    { text: "The plan: get up at four for the sunrise. What happened: got up at [eight|nine], had breakfast, went back to bed. It's called a holiday.", comments: ["There'll be another sunrise tomorrow", "You understand holidays", "What was for breakfast? => {Snack}, two plates"], tone: "funny", photos: ["beach"] },
    { text: "Has anybody been to {hometown} with small children? We're looking for a place to stay that is [close to the beach|not too busy], and food that isn't spicy.", comments: ["We went last month, the guesthouse by the pier was great => Could you send me the number?", "Bring hats and a jacket, it's windy", "There's lots of soup and porridge, you'll be fine"], tone: "plain", who: "parent", photos: [] },
    { text: "My suitcase disappeared at the airport with [all the gifts|three days of clothes] in it. Two hours later: [the family next to us had taken it, theirs looks the same|it was on a different belt the whole time]. Tie a bright ribbon around yours, friends. Trust me.", comments: ["Off to buy an orange ribbon", "Good thing you found it", "Those must have been two long hours"], tone: "funny", photos: [] },
    { text: "Night train to {hometown}. The seat next to me is empty, dinner is still warm, and outside there are [village lights|rice fields and a moon that keeps up with us]. Sometimes I'd rather not arrive.", comments: ["As a kid I really believed the moon was following us", "Have a good trip, text us when you're there", "What's for dinner? => Rice, {dish}, and crackers that are mostly crumbs"], hours: [19, 23], photos: ["train"] },
  ],
};
