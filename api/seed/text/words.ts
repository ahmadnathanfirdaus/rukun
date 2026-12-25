/** Everyday words that fill the "{...}" gaps when the writer does not provide them. */
export const WORDS: Record<string, readonly string[]> = {
  dish: ["rendang", "opor ayam", "soto ayam", "gulai nangka", "rawon", "pepes ikan", "semur daging", "ayam betutu", "coto daging", "ikan kuah kuning", "gudeg", "sate lilit", "asam padeh", "ayam woku", "nasi liwet", "pempek", "gulai pakis", "sup iga"],
  vegetable: ["tumis kangkung", "sayur asem", "lodeh", "oseng tempe", "tumis buncis", "plecing kangkung", "urap", "capcai rumahan", "sayur bening bayam", "tumis daun pepaya", "terung balado"],
  cake: ["klepon", "bika ambon", "kue lumpur", "lapis legit", "onde-onde", "putu ayu", "nastar", "kue lapis", "serabi", "bolu pandan", "dadar gulung", "pastel", "risol", "donat kentang"],
  snack: ["bakso", "mi ayam", "sate", "martabak", "batagor", "ketoprak", "nasi goreng", "soto", "pecel", "bubur ayam", "siomai", "lumpia", "gorengan", "tahu gejrot", "nasi kuning", "es campur"],
  plant: ["cabai", "tomat", "sirih gading", "monstera", "lidah mertua", "kemangi", "terung", "daun bawang", "jeruk limau", "bayam", "stroberi", "selada"],
  cat: ["Oyen", "Mochi", "Kecap", "Bulan", "Gembul", "Si Belang", "Cimol", "Pak RT", "Mimi", "Bakpao", "Cemong", "Manis", "Ciko"],
  child: ["Kirana", "Bimo", "Naya", "Arka", "Sekar", "Dito", "Alya", "Gilang", "Lintang", "Rafi"],
  team: ["Garuda Gang Mawar", "Persatuan RW 07", "Bintang Sore FC", "Elang Kampung", "Laskar Becek", "Tunas Muda", "Putra Pesisir"],
  book: ["kumpulan cerpen tentang pelabuhan", "novel detektif di kota kecil", "kisah keluarga penjual jamu", "cerita perjalanan naik sepeda", "novel tebal tentang mercusuar", "kumpulan puisi tentang dapur", "buku sejarah jalan-jalan kota"],
  major: ["Teknik sipil", "Pendidikan bahasa", "Akuntansi", "Kehutanan", "Ilmu komputer", "Peternakan", "Sastra Indonesia", "Keperawatan", "Arsitektur"],
  day: ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"],
};
/** From Sunday, as getDay() counts. */
export const DAY_NAMES = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"] as const;
export const PARTS_OF_DAY = { morning: "pagi ini", noon: "siang ini", afternoon: "sore ini", night: "malam ini" } as const;
