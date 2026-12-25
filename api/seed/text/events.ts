import type { EventScene } from "../../src/contexts/media/generated/banners/event.ts";

export interface EventIdea {
  title: string;
  description: string;
  scene: EventScene;
  /** Local start hour and length in hours. */
  start: number;
  hours: number;
}
export const EVENT_IDEAS: readonly EventIdea[] = [
  { title: "Konser Akustik Halaman Belakang", scene: "concert", start: 19, hours: 3, description: "Enam penampil dari {city} dan sekitarnya, panggung kecil, suara hangat. Bawa tikar sendiri, minuman tersedia dari warung warga.\n\nMasuk gratis, kotak saweran untuk para pemusik." },
  { title: "Panggung Musik Akhir Pekan", scene: "concert", start: 16, hours: 6, description: "Dari angklung sampai band sekolah. Pendaftaran penampil masih dibuka sampai tiga hari sebelum acara." },
  { title: "Bazar Kampung Malam", scene: "market", start: 17, hours: 5, description: "[Tiga puluh|Dua puluh lima] lapak makanan dan kerajinan dari warga {city}. Bawa kantong belanja sendiri, ada potongan harga kecil untuk yang membawanya." },
  { title: "Pasar Barang Bekas Layak Pakai", scene: "market", start: 16, hours: 5, description: "Buku, baju, perabot, mainan. Datang lebih awal kalau mau dapat yang bagus. Sisa barang disumbangkan ke posko warga." },
  { title: "Lari Pagi 5K Warga", scene: "run", start: 6, hours: 3, description: "Rute datar, jalan ditutup sementara, ada pos minum di kilometer dua dan empat. Jalan kaki boleh, dorong kereta bayi boleh." },
  { title: "Jalan Sehat dan Sarapan Bersama", scene: "run", start: 6, hours: 4, description: "Mulai dari {place}, selesai di meja makan panjang. Setiap keluarga membawa satu lauk untuk dibagi." },
  { title: "Kelas Foto dengan Ponsel", scene: "workshop", start: 9, hours: 4, description: "Belajar cahaya dan sudut pandang, langsung praktik di sekitar {place}. Peserta dibatasi [dua puluh|tiga puluh] orang." },
  { title: "Lokakarya Membuat Kompos", scene: "workshop", start: 9, hours: 3, description: "Bawa sisa sayur dari dapur, pulang membawa ember kompos pertamamu. Cocok untuk yang tinggal di rumah kecil." },
  { title: "Belajar Mencatat Keuangan Usaha", scene: "workshop", start: 13, hours: 3, description: "Untuk pemilik warung dan usaha rumahan. Kita praktik memakai buku tulis dan lembar kerja sederhana. Gratis." },
  { title: "Bengkel Menulis Cerita Pendek", scene: "workshop", start: 14, hours: 3, description: "Dua jam menulis, satu jam saling membaca. Tidak perlu pengalaman, cukup satu ingatan yang ingin diceritakan." },
  { title: "Nonton Layar Tancap", scene: "cinema", start: 19, hours: 3, description: "Film keluarga di lapangan {place}. Bawa tikar dan jaket. Jagung rebus tersedia, komentar bapak-bapak tidak bisa dihindari." },
  { title: "Malam Film Pendek Karya Warga", scene: "cinema", start: 19, hours: 3, description: "Sembilan film pendek buatan anak muda {city}, dilanjutkan obrolan dengan para pembuatnya." },
  { title: "Turnamen Bola Antar-RW", scene: "tournament", start: 8, hours: 9, description: "[Dua belas|Enam belas] tim, satu piala bergilir, banyak gengsi. Pendaftaran lewat ketua RW masing-masing." },
  { title: "Futsal Persahabatan", scene: "tournament", start: 19, hours: 3, description: "Tidak ada hadiah, hanya kaus kaki basah dan teman baru. Butuh dua tim lagi." },
  { title: "Festival Layang-Layang", scene: "kites", start: 9, hours: 8, description: "Lomba layangan hias, kelas membuat layangan untuk anak, dan langit {city} yang semoga cerah." },
  { title: "Sore Layangan Bareng Anak", scene: "kites", start: 15, hours: 3, description: "Bawa layangan sendiri atau buat di tempat. Kami siapkan bambu, kertas, dan lem." },
  { title: "Malam Seribu Lampion", scene: "lanterns", start: 18, hours: 4, description: "Lampion kertas buatan warga dinyalakan bersama di sepanjang {place}. Lampion memakai lampu kecil, bukan api." },
  { title: "Pentas Tari dan Dongeng", scene: "lanterns", start: 18, hours: 3, description: "Penampilan sanggar anak dari tiga kecamatan, ditutup dongeng dari seorang nenek yang tidak pernah membawa catatan." },
  { title: "Tanam Seratus Pohon", scene: "planting", start: 7, hours: 4, description: "Bibit dan alat disediakan, topi dan air minum bawa sendiri. Setiap pohon akan diberi nama penanamnya." },
  { title: "Bersih Sungai {city}", scene: "planting", start: 7, hours: 4, description: "Sarung tangan dan karung tersedia. Setelah selesai kita makan bersama di tepi sungai. Pakai sepatu yang boleh kotor." },
  { title: "Kemah Keluarga Semalam", scene: "camping", start: 14, hours: 20, description: "Api unggun, masak bersama, dan melihat bintang. Tenda bisa dipinjam, jumlahnya terbatas." },
  { title: "Belajar Mendaki untuk Pemula", scene: "camping", start: 6, hours: 9, description: "Jalur pendek, pemandu berpengalaman, banyak berhenti. Kita belajar menyiapkan ransel dan membawa turun sampah." },
  { title: "Reuni dan Makan Siang Bersama", scene: "reunion", start: 11, hours: 4, description: "Sudah berapa tahun? Datang saja, tidak perlu menjelaskan apa-apa. Bawa foto lama kalau ada." },
  { title: "Tukar Buku dan Teh Sore", scene: "reunion", start: 15, hours: 3, description: "Bawa satu buku yang kamu suka, pulang dengan buku kesukaan orang lain." },
  { title: "Makan Siang Tetangga", scene: "reunion", start: 11, hours: 3, description: "Meja panjang di {place}, setiap rumah membawa satu masakan. Warga baru sangat ditunggu." },
  { title: "Bazar Buku dan Tanaman", scene: "market", start: 15, hours: 6, description: "Dua hobi yang sama-sama memenuhi rumah. Ada pojok tukar bibit dan pojok baca untuk anak." },
  { title: "Kelas Memasak {dish}", scene: "workshop", start: 9, hours: 4, description: "Dipandu ibu-ibu {place} yang sudah memasaknya sejak remaja. Hasilnya dimakan bersama." },
  { title: "Gowes Keliling {city}", scene: "run", start: 6, hours: 4, description: "Rute [dua puluh|lima belas] kilometer, kecepatan santai, tiga kali berhenti makan. Helm wajib." },
  { title: "Tanam Sayur di Kebun Warga", scene: "planting", start: 8, hours: 3, description: "Kangkung, bayam, dan tomat untuk dapur bersama. Anak-anak boleh ikut memegang selang." },
  { title: "Malam Puisi dan Musik", scene: "concert", start: 19, hours: 3, description: "Panggung terbuka: baca puisi sendiri, puisi teman, atau cukup duduk mendengarkan." },
];
/** Hosted by the demo user, in this order: soon, later, past. */
export const DEMO_EVENTS = ["Tukar Buku dan Teh Sore", "Makan Siang Tetangga", "Bersih Sungai {city}"] as const;
