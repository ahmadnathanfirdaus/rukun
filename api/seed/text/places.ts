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
export const UNIVERSITIES = ["Universitas Nusa Cendekia", "Institut Seni Kencana", "Politeknik Karya Mandala", "Universitas Tirta Bangsa", "Sekolah Tinggi Bahasa Pelita", "Universitas Bumi Lestari", "Politeknik Bahari Utama", "Universitas Samudra Raya"] as const;
export const HIGH_SCHOOLS = ["SMA Harapan {city}", "SMK Karya Bakti {city}", "SMA Tunas Bangsa {city}"] as const;
export const EMPLOYERS: readonly { name: string; roles: readonly string[] }[] = [
  { name: "SD Pelita {city}", roles: ["Guru kelas", "Guru olahraga", "Guru musik", "Staf tata usaha"] },
  { name: "Klinik Sehat Bersama {city}", roles: ["Perawat", "Bidan", "Apoteker", "Petugas pendaftaran"] },
  { name: "Gudang Lintas Pulau {city}", roles: ["Pengemudi", "Staf gudang", "Kepala regu"] },
  { name: "Studio Garis Lurus", roles: ["Desainer grafis", "Ilustrator", "Fotografer"] },
  { name: "Kedai Teras {city}", roles: ["Barista", "Juru masak", "Pengelola kedai"] },
  { name: "Bengkel Maju Terus", roles: ["Mekanik", "Kasir", "Kepala bengkel"] },
  { name: "Perpustakaan Kota {city}", roles: ["Pustakawan", "Staf kegiatan anak"] },
  { name: "Koperasi Tani Makmur {city}", roles: ["Penyuluh pertanian", "Staf keuangan", "Petugas lapangan"] },
  { name: "Pabrik Tekstil Benang Emas", roles: ["Operator mesin", "Pengawas mutu", "Penjahit"] },
  { name: "Kreasi Kode Nusantara", roles: ["Pengembang web", "Penguji aplikasi", "Analis data"] },
  { name: "Penginapan Melati {city}", roles: ["Resepsionis", "Juru masak", "Pemandu wisata"] },
  { name: "Radio Suara {city}", roles: ["Penyiar", "Teknisi siaran", "Reporter"] },
];
export const OWN_BUSINESSES = ["Usaha katering rumahan", "Penjahit rumahan", "Toko kelontong keluarga", "Petani sayur", "Nelayan", "Tukang kayu", "Penulis lepas", "Budi daya ikan hias", "Warung makan", "Jasa foto acara"] as const;

export const DEMO_BIO = "Bikin situs di siang hari, menyelamatkan tanaman di sore hari. Suka kereta, buku bekas, dan {snack}.";
export const BIOS = [
  "Pecinta kopi tubruk dan obrolan panjang.", "Pelan-pelan, yang penting jalan.", "Ibu dua anak, tukang masak satu gang.", "Penikmat kereta malam.", "Belajar terus, salah tidak apa-apa.", "Rumahnya di {city}, hatinya di {hometown}.", "Suka kucing, pasrah pada kucing.", "Menanam cabai, memanen sabar.",
  "Pemain cadangan yang selalu siap.", "Percaya bahwa sambal menyelesaikan banyak hal.", "Jalan kaki, foto langit, pulang.", "Sedang membaca terlalu banyak buku sekaligus.", "Tertawa dulu, serius kemudian.", "Anak {hometown} yang merantau ke {city}.", "Warga biasa dengan jemuran yang sering kehujanan.", "Cari saya di lapangan tiap Sabtu sore.",
  "Bukan siapa-siapa, tapi hafal semua tukang bakso.", "Teman bicara yang baik, penyimpan rahasia yang lumayan.", "Learning something new every week.", "Hidup sederhana, makan enak.", "", "", "",
] as const;
