import type { Story, Topic } from "./topic.ts";

/** One or two lines, often shown on a colored background. */
export const thoughts: Topic = {
  tone: "warm", photos: [], feelings: ["happy", "tired", "grateful"],
  comments: ["Setuju", "Ini aku banget", "Dalam sekali", "Terima kasih, butuh baca ini hari ini", "Kutipan buat dipajang", "Haha, betul juga", "Wah, kena"],
  stories: [
    "Istirahat juga bagian dari pekerjaan.", "Yang pelan juga sampai.", "Hari ini cukup. Besok kita coba lagi.", "Rumah itu tempat sandal jepitmu tidak pernah hilang.",
    "Sudah makan? Kalau belum, makan dulu. Masalahnya nanti saja.", "Minum air putih, balas pesan ibumu, tidur lebih awal.", "Tidak semua grup harus dibalas malam ini.", "Salam untuk yang sedang berusaha diam-diam.",
    "Cita-cita {day} ini: rebahan tanpa merasa bersalah.", "Dompet tipis, kawan tebal. Alhamdulillah.", "Kalau capek, duduk dulu. Dunia tidak akan lari.", "Ternyata bahagia itu nasi hangat, telur, dan tidak ada yang buru-buru.",
    "Jangan lupa jemuran.", "Hal kecil yang bikin senang hari ini: [angkot langsung jalan|lampu hijau semua|ketemu uang di saku].", "Belajar bilang \"tidak tahu\" itu melegakan.",
    "Pulang tidak harus punya alasan.", "Semoga urusanmu dimudahkan, siapa pun yang membaca ini.", "Tanggal tua mengajarkan banyak hal, terutama matematika.", "Kerja keras boleh, lupa makan jangan.",
    "Orang baik itu ada. Tadi pagi satu orang menahan pintu lift untukku.", "Hari ini resmi: aku kalah dari diskon.", "Kangen, tapi gengsi. Akhirnya kirim gambar kucing.", "Semua orang sedang belajar. Termasuk yang kelihatan paling yakin.",
    "Doakan ya, besok hari penting.", "Teman yang baik: yang mengingatkan ada cabai di gigi.", "Musim hujan, musim mi rebus.", "Tidak apa-apa mulai dari nol. Nol itu juga angka.",
    "Tertawa sampai sakit perut hari ini. Terima kasih, {friend}.", "Yang penting bukan cepat, yang penting tidak berhenti.", "Sinyal hilang, obrolan datang.", "Sabtu selalu lebih pendek dari Senin. Tolong diselidiki.",
    "Kata Ibu: kalau ragu, tanya. Kalau malu, tanya pelan-pelan.", "Hari ini aku memaafkan diri sendiri karena lupa ulang tahun teman. Selamat ulang tahun, {friend}. Dua hari lalu.",
    "Terima kasih, badan. Hari ini kuat sekali.", "Satu hari lagi menuju libur. Bertahan.",
  ].map((text): Story => ({ text, comments: [] })).concat({ text: "Ada yang masih bangun? Sama.", comments: ["Masih, tidak tahu kenapa", "Tidur sana => Kamu dulu"], hours: [22, 23] }),
};

export const english: Topic = {
  tone: "warm", photos: ["coffee", "beach", "books", "city"], feelings: ["happy", "grateful", "excited"],
  comments: ["Love this!", "So true", "Where is this? => Near {city}, about an hour by motorbike", "Miss you, let's catch up soon => Yes please, coffee next week?", "Keren, bahasa Inggrisnya makin lancar", "Have fun!", "This made my day"],
  stories: [
    { text: "Practicing my English by writing one post a week. Topic of the week: my neighbor's rooster, who believes sunrise is at 2 a.m.", comments: ["The rooster needs a new calendar", "Haha, same rooster lives here", "Great progress, keep going!"], tone: "funny", photos: ["village"] },
    { text: "Three things I learned from my first solo trip: pack less, talk more, and always ask the old lady at the market where she eats.", comments: ["The last one is golden advice", "Where did you go? => A small town near {hometown}", "Adding this to my notes"], photos: ["market", "road"] },
    { text: "Slow morning, warm coffee, no plans. Highly recommended.", comments: ["Living the dream", "Five stars", "Save me a cup"], hours: [6, 11], photos: ["coffee"] },
    { text: "Our little reading club is turning one! We started with four people and a borrowed table. Now we need more chairs.", comments: ["Congrats! I'll bring a chair", "How do I join? => Just come on Saturday, no registration", "One year already, wow"], tone: "proud", photos: ["books"] },
    { text: "Got the scholarship. Still can't believe it. Mum cried, Dad pretended he had something in his eye.", comments: ["CONGRATULATIONS!", "So proud of you", "Dad's eye thing is universal"], tone: "proud", who: "student", photos: [] },
    { text: "The sea does not care about your inbox. Go outside.", comments: ["Printing this out", "My inbox disagrees", "Needed this today"], tone: "beautiful", photos: ["beach"] },
    { text: "Looking for a language buddy: I can help with Indonesian, you help me with English. Bad grammar welcome, snacks required.", comments: ["What kind of snacks? => Banana fritters, obviously", "I'm in!", "Boleh ikut walau masih pemula? => Boleh banget"], tone: "plain", photos: [] },
  ],
};

/** Only used inside groups. */
export const groupTalk: Topic = {
  tone: "plain", photos: [], feelings: [],
  comments: ["Selamat bergabung", "Hadir", "Siap, terima kasih infonya", "Menyimak dulu", "Setuju dengan aturannya", "Halo, salam kenal dari {city} => Salam kenal juga"],
  stories: [
    { text: "Halo semuanya, saya {me} dari {city}. Baru gabung hari ini, mohon bimbingannya. Sudah baca aturan, sudah baca kiriman lama, sekarang mau tanya: anggota di sini biasanya kumpul di mana?", comments: ["Selamat datang! Biasanya tiap akhir bulan => Wah, bulan depan aku ikut", "Halo, salam dari {city}", "Jangan sungkan bertanya ya"], tone: "warm" },
    { text: "Pengingat untuk anggota baru: gunakan kolom pencarian sebelum bertanya, sopan saat berbeda pendapat, dan jangan jualan di luar hari {day}. Terima kasih sudah menjaga grup ini tetap nyaman.", comments: ["Terima kasih admin", "Hari jualan jadi berapa hari? => Satu hari saja, seharian penuh", "Semoga makin tertib"] },
    { text: "Jajak pendapat: pertemuan berikutnya enaknya [Sabtu sore|Minggu pagi] atau hari kerja malam? Tulis pilihanmu di komentar, hasilnya diumumkan {day}.", comments: ["Sabtu sore", "Minggu pagi, sekalian sarapan", "Ikut suara terbanyak"] },
    { text: "Terima kasih untuk semua yang datang kemarin. Dari yang awalnya cuma [enam|delapan] orang, sekarang kursinya kurang. Fotonya menyusul ya.", comments: ["Seru sekali kemarin", "Ditunggu fotonya => Malam ini diunggah", "Bulan depan bawa kursi sendiri"], tone: "warm" },
    { text: "Pertanyaan pemula, jangan ditertawakan ya: kalau mau mulai, apa yang paling penting dibeli dulu? Dananya terbatas.", comments: ["Jangan beli apa-apa dulu, pinjam saja => Masuk akal, terima kasih", "Datang ke pertemuan, banyak yang mau meminjamkan", "Semua orang di sini pernah bertanya hal yang sama"] },
    { text: "Sudah lama jadi pembaca diam di sini. Hari ini memberanikan diri menulis: terima kasih, banyak sekali yang kupelajari dari kiriman kalian.", comments: ["Akhirnya muncul juga, salam kenal", "Ditunggu cerita-ceritanya", "Pembaca diam lainnya, ayo menyusul"], tone: "warm" },
    { text: "Rangkuman pertemuan terakhir:\n\n- Hadir [tujuh belas|dua puluh satu] orang\n- Kas aman sampai [tiga|empat] bulan ke depan\n- Tempat berikutnya di sekitar {place}\n- Yang membawa {cake} mohon membawanya lagi", comments: ["Poin terakhir paling penting", "Terima kasih rangkumannya", "Siapa yang bawa itu? => {Friend}, dan semua sepakat"] },
    { text: "Kalau baru bisa ikut kegiatan sebulan sekali karena kerja, apakah tetap boleh di sini? Rasanya tidak enak cuma jadi penonton.", comments: ["Boleh banget, tidak ada absen => Lega bacanya", "Aku juga begitu, sudah dua tahun", "Yang penting saling jaga, bukan sering-seringan"] },
    { text: "Satu hal yang kalian tahu sekarang, tapi andai saja tahu dari awal ikut hobi ini? Mulai dari aku: tidak usah terburu-buru beli alat bagus.", comments: ["Bertanya itu lebih cepat dari menebak", "Istirahat juga bagian dari latihan", "Hasil orang lain bukan ukuran kita => Ini yang paling lama kupahami"], tone: "warm" },
    { text: "Tolong bantu admin: dua akun mencurigakan masuk tadi malam dan mengirim tautan aneh. Jangan dibuka, laporkan saja. Sudah kami keluarkan.", comments: ["Terima kasih gerak cepatnya", "Pantas ada pesan masuk aneh => Abaikan saja, jangan dibalas", "Semoga tidak kejadian lagi"] },
    { text: "Tantangan pekan ini: unggah satu hasil yang menurutmu gagal, lalu ceritakan apa yang dipelajari. Yang paling jujur dapat [stiker|traktiran kopi] dari pengurus.", comments: ["Bahanku banyak sekali", "Akhirnya ada lomba yang bisa kumenangkan", "Batasnya sampai kapan? => {Day} malam"], tone: "funny" },
    { text: "Dicari sukarelawan untuk acara grup bulan depan: [dokumentasi|konsumsi|pendaftaran], masing-masing dua orang. Bayarannya makan siang dan ucapan terima kasih yang tulus.", comments: ["Aku konsumsi ya => Dicatat, terima kasih", "Dokumentasi siap", "Makan siangnya apa? Penting ini"], tone: "funny" },
  ],
};

/** What people write above a post they share. */
export const SHARE_TEXTS = [
  "Bagus ini, sayang kalau tidak dibagikan.", "Buat yang butuh.", "Baca sampai habis ya.", "Ini persis yang kita bicarakan kemarin, {friend}.", "Bantu sebarkan, siapa tahu ada yang di {city}.", "Setuju dengan semuanya.",
  "Disimpan di sini biar tidak lupa.", "Ikut senang bacanya.", "Haha, ini kita banget.", "", "", "Cerita kecil yang menghangatkan hari.", "Untuk grup keluarga yang selalu ribut soal ini.", "Akhirnya ada yang menuliskannya.", "Yang di rumah wajib baca.", "Sharing this one, too good.",
];

/** Text-only stories. */
export const STORY_TEXTS = [
  "Selamat {day}, semuanya!", "Lagi di jalan, doakan lancar", "Ada yang punya rekomendasi film ringan?", "Hujan lagi, tarik selimut lagi", "Terima kasih untuk hari ini", "Siapa mau {snack}? Aku titip", "Besok libur!", "Masih setengah jalan menuju akhir pekan",
  "Sudah minum air belum?", "Tanya dong: kopi atau teh?", "Selamat ulang tahun, {friend}!", "Pulang kampung, akhirnya", "Hari yang panjang, tapi baik", "Lagi belajar sabar, jangan diganggu", "Buka pesanan sampai nanti malam ya", "Sampai jumpa di {city}",
];

export const REPLIES = ["Betul juga", "Haha iya", "Nah, sepakat", "Terima kasih ya", "Siap", "Wah, baru tahu", "Aku juga begitu", "Amin", "Boleh banget", "Noted, makasih", "Ayo kapan-kapan", "Bisa saja kamu", "Hahaha", "Sama-sama", "Kangen, ayo ketemu", "Nanti aku kabari ya", "Persis", "Tos dulu", "Ditunggu kabarnya", "Kamu juga ya, semangat"] as const;
export const THANKS = ["Terima kasih banyak", "Siap, makasih infonya", "Oke, dicatat", "Wah, makasih ya", "Sip", "Mantap, terima kasih", "Baik, nanti kucoba", "Asyik, makasih"] as const;
