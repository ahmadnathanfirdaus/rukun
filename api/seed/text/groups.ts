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
    { name: "Berkebun di Lahan Sempit", description: "Pot, botol bekas, atap rumah: semua bisa jadi kebun. Tempat bertanya, tukar bibit, dan pamer panen walau cuma tiga buah cabai.", theme: "garden", topics: ["gardening"] },
    { name: "Kucing Kampung Indonesia", description: "Untuk kucing tanpa ras tapi penuh percaya diri. Berbagi cerita, info adopsi, dan bantuan mencari yang hilang.", theme: "cats", topics: ["cats"] },
    { name: "Akuarium dan Ikan Hias", description: "Dari toples cupang sampai akuarium tanaman. Tanya jawab soal air, pakan, dan ikan yang tiba-tiba mogok makan.", theme: "aquarium", topics: ["homeProjects", "sea"] },
    { name: "Pecatur Pos Ronda", description: "Main santai, analisis serius. Jadwal main bareng dibagikan tiap pekan.", theme: "chess", topics: ["neighborhood", "coffee"] },
    { name: "Pemancing Sabar", description: "Dapat ikan syukur, tidak dapat ya cerita. Info tempat mancing yang masih bersih dan cara merawatnya.", theme: "fishing", topics: ["sea"] },
    { name: "Pertukangan Rumahan", description: "Rak miring, keran bocor, kursi goyang yang tidak direncanakan goyang. Kita belajar memperbaiki sendiri.", theme: "crafts", topics: ["homeProjects"] },
  ],
  local: [
    { name: "Warga Dago Bersatu", description: "Info lingkungan, kerja bakti, barang hilang, dan kabar gang. Mohon pakai bahasa yang sopan.", theme: "village", topics: ["neighborhood", "rain"], city: "Bandung", isPrivate: true },
    { name: "Info Jalan dan Cuaca Bandung", description: "Kabar macet, genangan, dan penutupan jalan langsung dari warga.", theme: "city", topics: ["rain", "commuting"], city: "Bandung" },
    { name: "Kabar Kampung Yogyakarta", description: "Dari Kotagede sampai Kaliurang. Acara warga, cerita lama, dan tempat makan yang baru buka.", theme: "village", topics: ["neighborhood", "streetFood"], city: "Yogyakarta" },
    { name: "Perantau Makassar", description: "Tempat saling sapa, cari kontrakan, dan mengobati kangen kampung.", theme: "beach", topics: ["family", "streetFood"], city: "Makassar" },
    { name: "Arek Surabaya Guyub", description: "Kumpul, bantu, guyon. Aturan utama: jangan jualan sambil menyamar curhat.", theme: "city", topics: ["neighborhood", "commuting"], city: "Surabaya" },
    { name: "Warga Medan Berbagi", description: "Barang layak pakai, info kerja, dan rekomendasi makan malam.", theme: "business", topics: ["neighborhood", "streetFood"], city: "Medan" },
  ],
  learning: [
    { name: "Belajar Bahasa Inggris Tiap Hari", description: "Satu kiriman pendek setiap hari. Salah tata bahasa tidak apa-apa, yang penting mencoba.", theme: "books", topics: ["english"] },
    { name: "Klub Baca Sabtu Sore", description: "Satu buku sebulan, obrolan dua jam, camilan patungan. Boleh datang walau bukunya belum selesai.", theme: "books", topics: ["reading"], city: "Bandung" },
    { name: "Guru Saling Bantu", description: "Berbagi bahan ajar, ide permainan kelas, dan cerita lucu dari murid tanpa menyebut nama.", theme: "books", topics: ["school"], isPrivate: true },
    { name: "Pejuang Skripsi", description: "Revisi ke berapa hari ini? Tidak ada yang menghakimi. Ada jadwal menulis bersama tiap malam.", theme: "technology", topics: ["campus"] },
    { name: "Beasiswa dan Kampus", description: "Info pendaftaran, contoh surat, dan pengalaman wawancara dari yang sudah lewat.", theme: "books", topics: ["campus", "english"] },
    { name: "Bahasa Isyarat untuk Pemula", description: "Belajar isyarat dasar bersama teman Tuli. Latihan daring tiap Rabu, tatap muka sebulan sekali.", theme: "photography", topics: ["groupTalk", "school"] },
  ],
  technology: [
    { name: "Belajar Bikin Situs dari Nol", description: "HTML, CSS, lalu pelan-pelan yang lain. Pertanyaan paling dasar pun diterima dengan senang hati.", theme: "technology", topics: ["gadgets", "work"] },
    { name: "Servis Gawai Mandiri", description: "Tanya dulu sebelum membongkar. Ingat, cadangkan data dan cabut dayanya.", theme: "technology", topics: ["gadgets"] },
    { name: "Fotografi Ponsel", description: "Tidak perlu kamera mahal. Tema baru setiap pekan, saling beri masukan yang membangun.", theme: "photography", topics: ["photography"] },
    { name: "Rakit Elektronika Pemula", description: "Lampu otomatis, alat siram tanaman, dan percobaan yang kadang mengeluarkan bunyi aneh.", theme: "crafts", topics: ["homeProjects", "gadgets"] },
    { name: "Kerja Jarak Jauh Indonesia", description: "Cara mengatur waktu, mencari proyek, dan menjelaskan pekerjaan kita ke orang tua.", theme: "technology", topics: ["work", "coffee"] },
    { name: "Data untuk Semua", description: "Belajar mengolah angka dengan lembar kerja sampai kode sederhana. Contohnya dari kehidupan sehari-hari.", theme: "technology", topics: ["campus", "gadgets"] },
  ],
  sports: [
    { name: "Futsal Kamis Malam", description: "Main tiap Kamis pukul delapan. Yang telat jadi kiper.", theme: "football", topics: ["football"], city: "Bandung", isPrivate: true },
    { name: "Lari Pagi Tanpa Target", description: "Pace ngobrol, jarak semampunya, sarapan wajib. Kumpul tiap Minggu di kota masing-masing.", theme: "running", topics: ["sports"] },
    { name: "Gowes Santai Nusantara", description: "Rute ramah pemula, info bengkel, dan foto sepeda bersandar di pagar sawah.", theme: "cycling", topics: ["sports", "travel"] },
    { name: "Bola Kampung Mania", description: "Jadwal tarkam, cari lawan tanding, dan cerita gol yang makin lama makin jauh jaraknya.", theme: "football", topics: ["football"] },
    { name: "Badminton RT", description: "Raket pinjam boleh, semangat jangan. Info lapangan dan teman main.", theme: "running", topics: ["sports"] },
    { name: "Belajar Renang Dewasa", description: "Tidak ada kata terlambat. Berbagi tips mengapung dan rasa malu yang sama.", theme: "beach", topics: ["sports"] },
  ],
  food: [
    { name: "Resep Dapur Ibu", description: "Resep rumahan dengan takaran secukupnya. Tolong sertakan foto, gosong pun tidak apa-apa.", theme: "cooking", topics: ["cooking"] },
    { name: "Pemburu Jajanan Kaki Lima", description: "Gerobak, warung tenda, pasar malam. Tulis lokasi dan jam bukanya ya.", theme: "cooking", topics: ["streetFood"] },
    { name: "Kopi Rumahan", description: "Seduh sendiri, cerita bersama. Dari tubruk sampai saring.", theme: "cooking", topics: ["coffee"] },
    { name: "Kue Basah dan Kue Kering", description: "Dari klepon sampai nastar. Tempat bertanya kenapa adonan kita tidak mau naik.", theme: "cooking", topics: ["cooking", "smallBusiness"] },
    { name: "Bekal Hemat Mingguan", description: "Belanja sekali, masak dua kali, bekal lima hari. Ide menu dan catatan belanja.", theme: "cooking", topics: ["cooking"] },
    { name: "Kuliner Bandung Raya", description: "Rekomendasi jujur dari warga, bukan titipan. Sebutkan harga dan parkirnya.", theme: "city", topics: ["streetFood", "coffee"], city: "Bandung" },
  ],
  parenting: [
    { name: "Orang Tua Baru Belajar", description: "Kurang tidur bersama-sama. Berbagi cerita dan dukungan, untuk urusan medis tetap ke tenaga kesehatan.", theme: "parenting", topics: ["family"], isPrivate: true },
    { name: "Bapak-Bapak Bercerita", description: "Dongeng sebelum tidur, sarapan darurat, dan rambut anak yang gagal dikepang.", theme: "parenting", topics: ["family", "reading"] },
    { name: "Mainan Buatan Sendiri", description: "Kardus, tutup botol, dan imajinasi. Contoh dan ukurannya dibagikan di sini.", theme: "parenting", topics: ["homeProjects", "school"] },
    { name: "Ibu Bekerja", description: "Mengatur rumah, kantor, dan diri sendiri. Tidak ada yang harus sempurna.", theme: "parenting", topics: ["family", "work"], isPrivate: true },
    { name: "Tukar Baju Anak", description: "Baju kekecilan di rumahmu mungkin pas di rumah kami. Tulis ukuran dan kota.", theme: "fashion", topics: ["family", "smallBusiness"] },
    { name: "Belajar di Rumah Itu Seru", description: "Ide kegiatan tanpa layar untuk umur tiga sampai sepuluh tahun.", theme: "books", topics: ["school", "family"] },
  ],
  business: [
    { name: "UMKM Naik Kelas", description: "Belajar mencatat keuangan, memotret produk, dan menghadapi pembeli yang menghilang.", theme: "business", topics: ["smallBusiness"] },
    { name: "Pedagang Pasar Pagi", description: "Info harga harian, titip barang, dan saling jaga lapak.", theme: "business", topics: ["smallBusiness", "farming"] },
    { name: "Warung dan Kelontong", description: "Cara menata barang, menghitung stok, dan menolak utang dengan halus.", theme: "business", topics: ["smallBusiness", "neighborhood"] },
    { name: "Jahit dan Konveksi Rumahan", description: "Pola, kain, mesin macet, dan pesanan seragam. Mari saling oper pekerjaan.", theme: "fashion", topics: ["smallBusiness", "work"] },
    { name: "Petani Jual Langsung", description: "Dari kebun ke dapur tanpa berputar-putar. Tulis lokasi, jumlah, dan jadwal kirim.", theme: "farming", topics: ["farming"] },
    { name: "Info Kerja Harian", description: "Lowongan dari sesama anggota. Dilarang memungut biaya dalam bentuk apa pun.", theme: "business", topics: ["work"] },
  ],
  travel: [
    { name: "Pendaki Pulang Selamat", description: "Info jalur, cuaca, dan perlengkapan. Puncak itu bonus, pulang itu tujuan.", theme: "hiking", topics: ["hiking"] },
    { name: "Jalan Hemat Keliling Nusantara", description: "Rute, penginapan warga, dan cara menawar tanpa menyakiti hati.", theme: "beach", topics: ["travel"] },
    { name: "Pencinta Kereta", description: "Jadwal, foto jendela, dan perdebatan abadi soal kursi terbaik.", theme: "train", topics: ["commuting", "travel"] },
    { name: "Touring Motor Santai", description: "Tidak balapan, berhenti di tiap warung. Helm dan surat lengkap wajib.", theme: "touring", topics: ["travel"] },
    { name: "Pantai dan Pulau Kecil", description: "Tempat yang tenang, cara ke sana, dan cara menjaganya tetap bersih.", theme: "beach", topics: ["sea", "travel"] },
    { name: "Mudik Bareng", description: "Cari teman seperjalanan, tebengan, dan titipan oleh-oleh.", theme: "motoring", topics: ["travel", "family"], isPrivate: true },
  ],
  arts: [
    { name: "Musik Akustik Rumahan", description: "Rekaman pakai ponsel, suara tetangga ikut masuk. Semua tingkat kemampuan diterima.", theme: "music", topics: ["music"] },
    { name: "Batik dan Kain Nusantara", description: "Mengenal motif, cara merawat kain, dan cerita dari para perajin.", theme: "fashion", topics: ["smallBusiness", "family"] },
    { name: "Cerita Pendek Seratus Kata", description: "Satu tema, seratus kata, tenggat Jumat malam. Komentar yang baik adalah komentar yang membantu.", theme: "books", topics: ["reading", "thoughts"] },
    { name: "Foto Senja Indonesia", description: "Satu negara, tiga zona waktu, tak terhitung senja. Sebutkan lokasinya.", theme: "photography", topics: ["photography"] },
    { name: "Angklung dan Gamelan", description: "Jadwal latihan terbuka, pinjam alat, dan rekaman pertunjukan warga.", theme: "music", topics: ["music", "neighborhood"] },
    { name: "Gambar Tiap Hari", description: "Lima belas menit sehari, hasil apa pun boleh diunggah. Tantangan baru tiap bulan.", theme: "crafts", topics: ["homeProjects", "coffee"] },
  ],
};
/** Two of these belong to the demo user, who also joins the rest. */
export const DEMO_GROUPS = { admin: ["Klub Baca Sabtu Sore", "Warga Dago Bersatu"], member: ["Kuliner Bandung Raya", "Fotografi Ponsel", "Futsal Kamis Malam", "Resep Dapur Ibu", "Pencinta Kereta", "Kucing Kampung Indonesia", "Berkebun di Lahan Sempit", "Info Jalan dan Cuaca Bandung"] } as const;
