/** Everyday words that fill the "{...}" gaps when the writer does not provide them. Food keeps the name it has on the menu. */
export const WORDS: Record<string, readonly string[]> = {
  dish: ["rendang", "opor ayam", "soto ayam", "jackfruit curry", "rawon", "steamed fish in banana leaf", "semur", "ayam betutu", "coto", "yellow fish soup", "gudeg", "sate lilit", "sour fish curry", "ayam woku", "nasi liwet", "pempek", "fern curry", "rib soup"],
  vegetable: ["stir-fried water spinach", "sayur asem", "lodeh", "fried tempeh with chili", "stir-fried green beans", "plecing kangkung", "urap", "capcai", "clear spinach soup", "stir-fried papaya leaves", "spicy eggplant"],
  cake: ["klepon", "bika ambon", "kue lumpur", "layer cake", "onde-onde", "putu ayu", "pineapple cookies", "kue lapis", "serabi", "pandan cake", "coconut pancake rolls", "curry puffs", "risoles", "potato donuts"],
  snack: ["bakso", "mie ayam", "sate", "martabak", "batagor", "ketoprak", "nasi goreng", "soto", "pecel", "chicken porridge", "siomay", "lumpia", "fritters", "tahu gejrot", "nasi kuning", "es campur"],
  plant: ["chili", "tomato", "pothos", "monstera", "snake plant", "basil", "eggplant", "scallion", "lime", "spinach", "strawberry", "lettuce"],
  cat: ["Oyen", "Mochi", "Kecap", "Luna", "Gembul", "Stripes", "Cimol", "Mister Mayor", "Mimi", "Bakpao", "Smudge", "Manis", "Ciko"],
  child: ["Kirana", "Bimo", "Naya", "Arka", "Sekar", "Dito", "Alya", "Gilang", "Lintang", "Rafi"],
  team: ["Mawar Lane Eagles", "RW 07 United", "Evening Stars FC", "Village Hawks", "Mud Warriors", "Tunas Muda", "Sons of the Coast"],
  book: ["a book of short stories about a harbor", "a detective novel set in a small town", "a family story about people who sell jamu", "a travel book about crossing an island by bike", "a very thick novel about a lighthouse", "a book of poems about kitchens", "a history of old city streets"],
  major: ["Civil engineering", "Language teaching", "Accounting", "Forestry", "Computer science", "Animal science", "Indonesian literature", "Nursing", "Architecture"],
  day: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
};
/** From Sunday, as getDay() counts. */
export const DAY_NAMES: readonly string[] = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const PARTS_OF_DAY = { morning: "this morning", noon: "at lunchtime", afternoon: "this afternoon", night: "tonight" };
