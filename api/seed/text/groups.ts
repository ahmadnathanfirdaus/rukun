import type { GroupTheme } from "../../src/contexts/media/generated/banners/group.ts";
import type { TopicId } from "./topics/index.ts";

/** The values the web app filters and translates. */
export type GroupCategory = "hobbies" | "local" | "learning" | "technology" | "sports" | "food" | "parenting" | "business" | "travel" | "arts";
export interface GroupIdea {
  name: string;
  description: string;
  theme: GroupTheme;
  topics: readonly TopicId[];
  isPrivate?: boolean;
  /** Most members live here. */
  city?: string;
}
export const GROUP_IDEAS: Record<GroupCategory, readonly GroupIdea[]> = {
  hobbies: [
    { name: "Gardening in Small Spaces", description: "Pots, old bottles, the roof: anything can be a garden. Ask questions, swap seedlings, and show off your harvest, even if it's three chilies.", theme: "garden", topics: ["gardening"] },
    { name: "Street Cats of Indonesia", description: "For cats without a pedigree and with plenty of confidence. Stories, adoptions, and help finding the ones that got lost.", theme: "cats", topics: ["cats"] },
    { name: "Aquariums and Ornamental Fish", description: "From a single betta in a jar to planted tanks. Questions about water, food, and fish that suddenly refuse to eat.", theme: "aquarium", topics: ["homeProjects", "sea"] },
    { name: "Guard Post Chess Players", description: "We play for fun and analyze very seriously. The schedule goes up every week.", theme: "chess", topics: ["neighborhood", "coffee"] },
    { name: "Patient Anglers", description: "If we catch something, great. If not, there's a story. Where the water is still clean, and how to keep it that way.", theme: "fishing", topics: ["sea"] },
    { name: "Home Repairs", description: "Crooked shelves, dripping taps, chairs that weren't meant to rock. We learn to fix it ourselves.", theme: "crafts", topics: ["homeProjects"] },
  ],
  local: [
    { name: "Dago Neighbors", description: "News from the area, clean-up days, lost things, and what's going on in our lane. Please keep it friendly.", theme: "village", topics: ["neighborhood", "rain"], city: "Bandung", isPrivate: true },
    { name: "Bandung Roads and Weather", description: "Traffic jams, flooding, and closed roads, straight from the people who are stuck there.", theme: "city", topics: ["rain", "commuting"], city: "Bandung" },
    { name: "Yogyakarta Village News", description: "From Kotagede to Kaliurang. Local events, old stories, and places to eat that have just opened.", theme: "village", topics: ["neighborhood", "streetFood"], city: "Yogyakarta" },
    { name: "Far from Makassar", description: "Say hello, find a room, and feel a little less homesick.", theme: "beach", topics: ["family", "streetFood"], city: "Makassar" },
    { name: "Surabaya Together", description: "Meet, help, joke around. Rule number one: no sales pitches disguised as personal stories.", theme: "city", topics: ["neighborhood", "commuting"], city: "Surabaya" },
    { name: "Medan Gives Away", description: "Things that are still good, job offers, and tips for dinner.", theme: "business", topics: ["neighborhood", "streetFood"], city: "Medan" },
  ],
  learning: [
    { name: "English Every Day", description: "One short post a day. Grammar mistakes are fine, trying is what counts.", theme: "books", topics: ["english"] },
    { name: "Saturday Book Club", description: "One book a month, two hours of talking, and snacks we pay for together. You can come even if you haven't finished the book.", theme: "books", topics: ["reading"], city: "Bandung" },
    { name: "Teachers Help Teachers", description: "Teaching material, classroom games, and funny things pupils say, without names.", theme: "books", topics: ["school"], isPrivate: true },
    { name: "Thesis Survivors", description: "Which revision is it today? No judging here. We write together every evening.", theme: "technology", topics: ["campus"] },
    { name: "Scholarships and Universities", description: "Deadlines, sample letters, and interview stories from people who've been through it.", theme: "books", topics: ["campus", "english"] },
    { name: "Sign Language for Beginners", description: "Learn the basics together with Deaf friends. Online practice every Wednesday, and we meet in person once a month.", theme: "photography", topics: ["groupTalk", "school"] },
  ],
  technology: [
    { name: "Build a Website from Scratch", description: "HTML, CSS, and then slowly everything else. The most basic questions are very welcome.", theme: "technology", topics: ["gadgets", "work"] },
    { name: "Fix Your Own Devices", description: "Ask before you open it. And remember: back up your data and unplug it first.", theme: "technology", topics: ["gadgets"] },
    { name: "Phone Photography", description: "You don't need an expensive camera. A new theme every week, and feedback that helps.", theme: "photography", topics: ["photography"] },
    { name: "Electronics for Beginners", description: "Lights that switch themselves on, machines that water plants, and experiments that sometimes make strange noises.", theme: "crafts", topics: ["homeProjects", "gadgets"] },
    { name: "Remote Work Indonesia", description: "How to plan your day, how to find projects, and how to explain to your parents what you do.", theme: "technology", topics: ["work", "coffee"] },
    { name: "Data for Everyone", description: "Work with numbers, from spreadsheets to simple code. All examples come from everyday life.", theme: "technology", topics: ["campus", "gadgets"] },
  ],
  sports: [
    { name: "Thursday Night Futsal", description: "We play every Thursday at eight. If you're late, you're the goalkeeper.", theme: "football", topics: ["football"], city: "Bandung", isPrivate: true },
    { name: "Morning Runs Without a Goal", description: "Slow enough to chat, as far as you like, and breakfast is mandatory. Every Sunday in your own city.", theme: "running", topics: ["sports"] },
    { name: "Easy Rides", description: "Routes for beginners, good repair shops, and pictures of bikes leaning on rice field fences.", theme: "cycling", topics: ["sports", "travel"] },
    { name: "Village Football Fans", description: "Local matches, teams looking for opponents, and goals that get longer every time we tell them.", theme: "football", topics: ["football"] },
    { name: "Neighborhood Badminton", description: "You can borrow a racket, but bring your own energy. Courts and people to play with.", theme: "running", topics: ["sports"] },
    { name: "Adults Learning to Swim", description: "It's never too late. We share tips for floating, and we're all equally embarrassed.", theme: "beach", topics: ["sports"] },
  ],
  food: [
    { name: "Recipes from Mom's Kitchen", description: "Home cooking where every amount is \"enough\". Please add a picture, burnt is fine.", theme: "cooking", topics: ["cooking"] },
    { name: "Street Food Hunters", description: "Carts, tents, night markets. Tell us where it is and when it's open.", theme: "cooking", topics: ["streetFood"] },
    { name: "Coffee at Home", description: "Make your own, talk about it together. Every method is welcome, from the simplest cup up.", theme: "cooking", topics: ["coffee"] },
    { name: "Cakes and Cookies", description: "From klepon to pineapple cookies. The place to ask why the dough won't rise.", theme: "cooking", topics: ["cooking", "smallBusiness"] },
    { name: "Lunchboxes on a Budget", description: "Shop once, cook twice, eat for five days. Menu ideas and shopping lists.", theme: "cooking", topics: ["cooking"] },
    { name: "Eating Out in Bandung", description: "Honest tips from people who live here, no ads. Please mention the price and the parking.", theme: "city", topics: ["streetFood", "coffee"], city: "Bandung" },
  ],
  parenting: [
    { name: "New Parents, Still Learning", description: "Losing sleep together. Stories and support. For medical questions, please ask a professional.", theme: "parenting", topics: ["family"], isPrivate: true },
    { name: "Dads Tell Stories", description: "Bedtime stories, emergency breakfasts, and braids that didn't work out.", theme: "parenting", topics: ["family", "reading"] },
    { name: "Homemade Toys", description: "Cardboard, bottle caps, and imagination. We share examples with measurements.", theme: "parenting", topics: ["homeProjects", "school"] },
    { name: "Working Moms", description: "A home, a job, and yourself. Nothing here has to be perfect.", theme: "parenting", topics: ["family", "work"], isPrivate: true },
    { name: "Kids' Clothes Swap", description: "What's too small in your house may be just right in ours. Please write the size and the city.", theme: "fashion", topics: ["family", "smallBusiness"] },
    { name: "Learning at Home Is Fun", description: "Things to do without a screen, for ages three to ten.", theme: "books", topics: ["school", "family"] },
  ],
  business: [
    { name: "Small Business, Next Step", description: "Keeping books, taking pictures of what you sell, and dealing with buyers who disappear.", theme: "business", topics: ["smallBusiness"] },
    { name: "Morning Market Traders", description: "Today's prices, sending goods along, and keeping an eye on each other's stalls.", theme: "business", topics: ["smallBusiness", "farming"] },
    { name: "Corner Shops", description: "How to arrange the shelves, count the stock, and say a polite no to buying on credit.", theme: "business", topics: ["smallBusiness", "neighborhood"] },
    { name: "Sewing at Home", description: "Patterns, fabric, stuck machines, and orders for uniforms. If you have too much work, pass it on.", theme: "fashion", topics: ["smallBusiness", "work"] },
    { name: "Straight from the Farm", description: "From the field to the kitchen without detours. Write where, how much, and when you deliver.", theme: "farming", topics: ["farming"] },
    { name: "Daily Job Board", description: "Jobs posted by members. Asking for a fee of any kind is not allowed.", theme: "business", topics: ["work"] },
  ],
  travel: [
    { name: "Hikers Who Come Home Safe", description: "Trails, weather, and gear. The summit is a bonus, getting home is the goal.", theme: "hiking", topics: ["hiking"] },
    { name: "Indonesia on a Budget", description: "Routes, guesthouses, and how to haggle without hurting anybody's feelings.", theme: "beach", topics: ["travel"] },
    { name: "Train Lovers", description: "Timetables, pictures from the window, and the endless debate about the best seat.", theme: "train", topics: ["commuting", "travel"] },
    { name: "Easygoing Motorbike Tours", description: "We don't race and we stop for food a lot. Helmet and papers are required.", theme: "touring", topics: ["travel"] },
    { name: "Beaches and Small Islands", description: "Quiet places, how to get there, and how to keep them clean.", theme: "beach", topics: ["sea", "travel"] },
    { name: "Going Home Together", description: "Find people to travel with, a free seat, or somebody who can take a parcel along.", theme: "motoring", topics: ["travel", "family"], isPrivate: true },
  ],
  arts: [
    { name: "Acoustic Music at Home", description: "Recorded on a phone, with the neighbors in the background. All levels are welcome.", theme: "music", topics: ["music"] },
    { name: "Batik and Indonesian Textiles", description: "Learn the patterns, look after your fabrics, and hear from the people who make them.", theme: "fashion", topics: ["smallBusiness", "family"] },
    { name: "Hundred-Word Stories", description: "One theme, one hundred words, deadline on Friday night. A good comment is one that helps.", theme: "books", topics: ["reading", "thoughts"] },
    { name: "Indonesian Sunsets", description: "One country, three time zones, countless sunsets. Tell us where you were.", theme: "photography", topics: ["photography"] },
    { name: "Angklung and Gamelan", description: "Open rehearsals, instruments to borrow, and recordings of local shows.", theme: "music", topics: ["music", "neighborhood"] },
    { name: "A Drawing a Day", description: "Fifteen minutes a day, and you can post whatever comes out. A new challenge every month.", theme: "crafts", topics: ["homeProjects", "coffee"] },
  ],
};
/** Two of these belong to the demo user, who also joins the rest. */
export const DEMO_GROUPS = { admin: ["Saturday Book Club", "Dago Neighbors"], member: ["Eating Out in Bandung", "Phone Photography", "Thursday Night Futsal", "Recipes from Mom's Kitchen", "Train Lovers", "Street Cats of Indonesia", "Gardening in Small Spaces", "Bandung Roads and Weather"] } as const;
