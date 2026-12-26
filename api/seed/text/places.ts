export interface City {
  name: string;
  /** How many people live there, relative to the others. */
  weight: number;
  places: readonly string[];
  /** Only where commuter or long-distance trains stop. */
  station?: string;
}
export const CITIES: readonly City[] = [
  { name: "Bandung", weight: 10, places: ["Dago", "Alun-Alun", "Braga", "Taman Lansia", "Cihapit"], station: "Kiaracondong" },
  { name: "Jakarta", weight: 12, places: ["Tebet", "Rawamangun", "Kota Tua", "Kemayoran", "Cikini"], station: "Manggarai" },
  { name: "Surabaya", weight: 8, places: ["Darmo", "Kenjeran", "Taman Bungkul", "Wonokromo"], station: "Gubeng" },
  { name: "Yogyakarta", weight: 8, places: ["Kotagede", "Prawirotaman", "Alun-Alun Kidul", "Kaliurang"], station: "Lempuyangan" },
  { name: "Semarang", weight: 6, places: ["Kota Lama", "Tembalang", "Simpang Lima", "Banyumanik"], station: "Poncol" },
  { name: "Medan", weight: 6, places: ["Kesawan", "Padang Bulan", "Medan Baru", "Polonia"], station: "Medan" },
  { name: "Makassar", weight: 6, places: ["Losari", "Tamalanrea", "Panakkukang", "Paotere"] },
  { name: "Malang", weight: 5, places: ["Ijen", "Kayutangan", "Tlogomas", "Sawojajar"], station: "Kota Baru" },
  { name: "Denpasar", weight: 5, places: ["Sanur", "Renon", "Kesiman", "Ubung"] },
  { name: "Bogor", weight: 5, places: ["Surya Kencana", "Sempur", "Empang", "Tajur"], station: "Bogor" },
  { name: "Palembang", weight: 4, places: ["Jakabaring", "Ilir Barat", "Kambang Iwak", "Plaju"], station: "Kertapati" },
  { name: "Padang", weight: 4, places: ["Pantai Purus", "Pondok", "Lubuk Begalung", "Muaro"], station: "Padang" },
  { name: "Solo", weight: 4, places: ["Laweyan", "Manahan", "Pasar Gede", "Banjarsari"], station: "Purwosari" },
  { name: "Balikpapan", weight: 3, places: ["Kemala", "Manggar", "Sepinggan"] },
  { name: "Pontianak", weight: 3, places: ["Tepian Kapuas", "Sungai Jawi", "Siantan"] },
  { name: "Banjarmasin", weight: 3, places: ["Siring", "Kuin", "Sungai Miai"] },
  { name: "Manado", weight: 3, places: ["Malalayang", "Tikala", "Wanea"] },
  { name: "Pekanbaru", weight: 3, places: ["Panam", "Senapelan", "Tampan"] },
  { name: "Mataram", weight: 3, places: ["Ampenan", "Cakranegara", "Sekarbela"] },
  { name: "Banda Aceh", weight: 2, places: ["Ulee Lheue", "Peunayong", "Darussalam"] },
  { name: "Ambon", weight: 2, places: ["Batu Merah", "Natsepa", "Passo"] },
  { name: "Kupang", weight: 2, places: ["Lasiana", "Oebobo", "Kelapa Lima"] },
  { name: "Jayapura", weight: 2, places: ["Sentani", "Abepura", "Hamadi"] },
];
export const HOMETOWNS = [
  "Garut", "Kebumen", "Blitar", "Bukittinggi", "Rantepao", "Singaraja", "Ende", "Ternate", "Tegal", "Banyuwangi", "Wonosobo", "Sumedang", "Pacitan", "Berastagi", "Bulukumba", "Singkawang", "Sumbawa", "Tanjung Pandan", "Tasikmalaya", "Magelang", "Jember", "Kudus", "Lumajang", "Payakumbuh", "Balige", "Tomohon", "Kuningan", "Pagar Alam", "Tual", "Atambua", "Biak", "Sigli", "Cilacap", "Tulungagung",
] as const;

/** Invented schools and employers; "{city}" becomes the city they are in. */
export const UNIVERSITIES = ["Nusa Cendekia University", "Kencana Institute of the Arts", "Karya Mandala Polytechnic", "Tirta Bangsa University", "Pelita College of Languages", "Bumi Lestari University", "Bahari Utama Polytechnic", "Samudra Raya University"] as const;
export const HIGH_SCHOOLS = ["Harapan High School {city}", "Karya Bakti Vocational School {city}", "Tunas Bangsa High School {city}"] as const;
export const EMPLOYERS: readonly { name: string; roles: readonly string[] }[] = [
  { name: "Pelita Primary School {city}", roles: ["Class teacher", "Sports teacher", "Music teacher", "School secretary"] },
  { name: "Sehat Bersama Clinic {city}", roles: ["Nurse", "Midwife", "Pharmacist", "Receptionist"] },
  { name: "Lintas Pulau Logistics {city}", roles: ["Driver", "Warehouse worker", "Team leader"] },
  { name: "Garis Lurus Studio", roles: ["Graphic designer", "Illustrator", "Photographer"] },
  { name: "Teras Coffee {city}", roles: ["Barista", "Cook", "Café manager"] },
  { name: "Maju Terus Garage", roles: ["Mechanic", "Cashier", "Workshop manager"] },
  { name: "{city} City Library", roles: ["Librarian", "Children's program assistant"] },
  { name: "Tani Makmur Cooperative {city}", roles: ["Farming adviser", "Bookkeeper", "Field officer"] },
  { name: "Benang Emas Textiles", roles: ["Machine operator", "Quality inspector", "Tailor"] },
  { name: "Kreasi Kode Nusantara", roles: ["Web developer", "App tester", "Data analyst"] },
  { name: "Melati Guesthouse {city}", roles: ["Receptionist", "Cook", "Tour guide"] },
  { name: "Radio Suara {city}", roles: ["Radio host", "Sound technician", "Reporter"] },
];
export const OWN_BUSINESSES = ["Home caterer", "Tailor working from home", "Family grocery shop", "Vegetable farmer", "Fisherman", "Carpenter", "Freelance writer", "Ornamental fish breeder", "Runs a small eatery", "Event photographer"] as const;
export const STUDENT = "Student";

export const DEMO_BIO = "Builds websites by day, rescues houseplants by night. Likes trains, second-hand books, and {snack}.";
export const BIOS = [
  "Black coffee and long conversations.", "Slowly, but I'm getting there.", "Mom of two, cook for the whole street.", "Night train enthusiast.", "Always learning, often wrong.", "House in {city}, heart in {hometown}.", "Likes cats. The cats decide the rest.", "I plant chilies and harvest patience.",
  "The substitute who's always ready.", "Believes sambal solves most things.", "Walks, takes pictures of the sky, goes home.", "Reading too many books at the same time.", "Laugh first, be serious later.", "From {hometown}, lost in {city}.", "Ordinary person whose laundry always gets rained on.", "Find me on the field every Saturday afternoon.",
  "Nobody special, but I know every bakso cart in town.", "Good listener, decent keeper of secrets.", "Learning something new every week.", "Simple life, good food.", "", "", "",
] as const;
