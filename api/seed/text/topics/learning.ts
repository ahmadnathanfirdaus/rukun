import type { Topic } from "./topic.ts";

export const school: Topic = {
  tone: "warm", photos: ["classroom", "books", "desk"], feelings: ["proud", "happy", "tired"],
  comments: ["Semangat belajarnya", "Gurunya sabar sekali", "Jadi ingat zaman sekolah dulu", "Kelas berapa sekarang? => Kelas empat, cepat sekali rasanya", "Pintar, titip salam ya"],
  stories: [
    { text: "Hari ini di kelas ada yang bertanya, \"Bu, kalau hujan turun, naiknya kapan?\" Pelajaran tentang siklus air jadi [paling ramai|yang paling mereka ingat].", comments: ["Pertanyaan ilmuwan masa depan", "Jawabannya apa, Bu? => Kami gambar bersama di papan tulis", "Anak-anak memang juara bertanya"], tone: "warm", photos: ["classroom"], who: "worker" },
    { text: "PR anak kelas [tiga|empat]: buat prakarya dari barang bekas, dikumpulkan besok, baru bilang {time}. Satu rumah sekarang jadi pabrik kardus.", comments: ["Baru bilang malam-malam itu tradisi", "Lem dan guntingnya masih ada?", "Jadi apa akhirnya? => Robot, tapi mirip lemari"], tone: "funny", who: "parent", hours: [18, 22], photos: ["desk"] },
    { text: "Reuni kecil angkatan kami. Yang dulu [suka tidur di kelas|tidak pernah bawa pulpen] sekarang jadi guru. Katanya sekarang dia paham perasaan guru kami.", comments: ["Karma yang manis", "Kangen semuanya, kok aku tidak diajak => Tahun depan wajib datang", "Guru kita pasti tersenyum"], tone: "funny", photos: ["classroom", "meal"] },
    { text: "Murid yang dulu paling takut maju ke depan kelas, tadi [membacakan puisinya sendiri|jadi pembawa acara]. Suaranya gemetar di awal, lantang di akhir. Aku yang duduk di belakang malah berkaca-kaca.", comments: ["Ikut merinding bacanya", "Terima kasih sudah percaya sama anak-anak", "Semoga makin berani"], tone: "proud", photos: ["classroom"], who: "worker" },
    { text: "Anak berangkat sekolah sendiri untuk pertama kali. Jaraknya cuma [tiga ratus meter|dua gang]. Aku mengikuti dari jauh sambil pura-pura beli sayur.", comments: ["Semua orang tua pernah begini", "Ketahuan tidak? => Dia menoleh dan melambai, ketahuan", "Sayurnya jadi beli?"], tone: "warm", who: "parent", hours: [6, 12], photos: ["village"] },
    { text: "Butuh [buku cerita|sepatu sekolah nomor 34-37] layak pakai untuk adik-adik di {place}. Yang mau berbagi, kami terima sampai {day}.", comments: ["Aku ada dua pasang, kirim ke mana? => Aku kirim alamatnya lewat pesan ya", "Boleh yang agak pudar? => Boleh, asal masih kuat", "Dibantu sebar"], tone: "plain", photos: ["books"] },
  ],
};

export const campus: Topic = {
  tone: "plain", photos: ["desk", "books", "coffee", "classroom"], feelings: ["tired", "excited", "proud"],
  comments: ["Semangat, wisuda menunggu", "Pelan-pelan yang penting maju", "Jurusan apa? => {Major}", "Dosenku dulu juga begitu", "Kamu pasti bisa", "Traktiran jangan lupa kalau sudah lulus => Mi instan ya"],
  stories: [
    { text: "Revisi bab dua yang [keempat|kelima]. Komentar dosennya cuma satu: \"Sudah lebih baik.\" Dibaca berulang kali seperti surat cinta.", comments: ["Itu pujian tertinggi dosen pembimbing", "Bingkai dan pajang", "Bab tiga menanti => Jangan diingatkan dulu, biar aku senang sehari"], tone: "funny", who: "student" },
    { text: "SIDANG SELESAI. Tangan dingin, suara hilang, tapi [lulus|lulus dengan revisi kecil]! Terima kasih buat Ibu yang tiap subuh kirim pesan \"sudah makan?\"", comments: ["SELAMAAAT", "Bangga banget sama kamu", "Akhirnya bisa tidur => Dua belas jam tanpa jeda", "Ibunya pasti menangis bahagia"], tone: "proud", who: "student", feelings: ["proud", "grateful"] },
    { text: "Anak kos akhir bulan: [telur dibagi untuk dua hari|nasi, kecap, dan harapan]. Kreativitas lahir dari dompet yang tipis.", comments: ["Kecap itu bumbu serbaguna", "Sini makan di rumahku => Serius? Aku berangkat sekarang", "Tinggal seminggu lagi, bertahanlah"], tone: "funny", who: "student", photos: ["noodles", "meal"] },
    { text: "Kelompok belajar [statistik|bahasa Inggris|kimia dasar] tiap {day} sore di perpustakaan kota. Terbuka untuk siapa saja, gratis, yang penting mau saling bantu.", comments: ["Boleh untuk anak SMA? => Boleh, malah ada dua orang", "Mulai jam berapa? => Jam empat sampai enam", "Akhirnya ada juga di {city}"], tone: "plain", photos: ["books"] },
    { text: "Presentasi kelompok berisi enam orang, yang mengerjakan [dua|satu setengah]. Yang setengah itu dia mengganti warna judul.", comments: ["Mengganti warna judul juga butuh rasa", "Selalu ada, di semua kampus", "Namanya tetap dicantumkan? => Dicantumkan, huruf kecil"], tone: "funny", who: "student", photos: ["desk"] },
    { text: "Kuliah sambil jaga toko. Buku di bawah meja kasir, dibuka tiap sepi. Tadi ada pembeli bilang, \"Dulu saya juga begitu, Dik.\" Beliau sekarang [dosen|punya tiga toko].", comments: ["Semoga kamu menyusul", "Pembeli yang meninggalkan semangat", "Salut, jaga kesehatan ya"], tone: "proud", who: "student", photos: ["books"] },
  ],
};

export const reading: Topic = {
  tone: "warm", photos: ["books", "coffee", "rain"], feelings: ["happy", "excited"],
  comments: ["Masuk daftar baca", "Pinjam dong kalau sudah selesai => Boleh, tapi janji dikembalikan", "Tebal tidak? => Tiga ratusan halaman, tapi cepat habis", "Aku juga lagi baca {book}", "Tumpukan bukuku malah nambah terus"],
  stories: [
    { text: "Selesai baca {book}. Tiga hal yang tertinggal: tokohnya tidak ada yang sepenuhnya jahat, [hujan muncul di tiap bab|makanannya digambarkan enak sekali], dan aku baru tidur jam dua.", comments: ["Baru tidur jam dua itu ulasan terbaik", "Akhirnya sedih tidak? => Hangat, tapi ada ganjalnya sedikit", "Langsung cari di perpustakaan"] },
    { text: "Target tahun ini [dua belas|dua puluh] buku. Sudah [empat|tujuh] yang selesai, sembilan yang dibeli, dan satu yang dipakai mengganjal meja.", comments: ["Yang mengganjal meja judulnya apa? => Kamus lama, posisinya terhormat", "Membeli buku dan membaca buku itu dua hobi berbeda", "Semangat kejar target"], tone: "funny" },
    { text: "Tukar buku yuk. Aku punya {book} dan [kumpulan cerita pendek|buku resep lama]. Cari cerita [detektif|anak-anak|sejarah kota]. COD {city} atau lewat pos.", comments: ["Aku ada cerita detektif, masih mulus => Wah mau, aku kirim pesan ya", "Seru, tahun lalu dapat tiga dari sini", "Untuk luar pulau bisa? => Bisa, ongkir masing-masing"], tone: "plain" },
    { text: "Membacakan cerita sebelum tidur. Baru dua halaman, yang tidur [duluan malah aku|bapaknya]. Dibangunkan dengan kalimat, \"Lanjut, itu kancilnya gimana?\"", comments: ["Kancilnya gimana jadinya?", "Selalu begini di rumah kami", "Suatu hari dia yang membacakan untukmu"], tone: "funny", who: "parent", hours: [19, 23] },
    { text: "Toko buku bekas di {place} mau tutup karena pemiliknya pensiun. Tadi beli [empat|enam] buku, di dalam salah satunya ada surat dari tahun 1987. Isinya cuma, \"Aku tunggu di halte, bawa payung.\"", comments: ["Semoga mereka bertemu", "Merinding manis", "Suratnya disimpan? => Kukembalikan ke bukunya, biar tetap di situ"], tone: "beautiful" },
  ],
};
