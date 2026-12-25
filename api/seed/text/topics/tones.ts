import type { ReactionKind } from "rukun-contract";
import type { Tone } from "./topic.ts";

/** Comments that fit any post of that tone. */
export const TONE_COMMENTS: Record<Tone, readonly string[]> = {
  warm: ["Hangat bacanya", "Senyum sendiri aku", "Terima kasih sudah berbagi cerita", "Semoga hari-harimu selalu begini", "Ikut senang", "❤️", "Manis sekali", "Bikin adem", "Cerita begini perlu lebih banyak", "🥰🥰", "Jadi ingat rumah", "Semoga berkah selalu", "Hati jadi penuh", "Suka sekali ceritanya", "🤗"],
  funny: ["Hahaha", "Ngakak sampai diliatin orang", "😂😂😂", "Ampun, sakit perut", "Ada-ada saja", "Aku ketawa di tempat umum gara-gara ini", "Wkwkwk", "Tolong, ini terlalu nyata", "Hiburan pagi yang kubutuhkan", "🤣", "Bisa-bisanya", "Kirim ke grup keluarga ah", "Kok bisa sih", "Lucu tapi kasihan", "Simpan ceritanya untuk acara tujuh belasan"],
  sad: ["Semoga dikuatkan", "Peluk dari jauh", "Ikut prihatin", "Sabar ya", "Semoga segera membaik", "🙏", "Kabari kalau butuh apa-apa", "Turut mendoakan", "Tetap semangat ya", "Jangan sungkan minta tolong", "🤲", "Kami di sini kalau perlu teman ngobrol", "Semoga ada kabar baik secepatnya"],
  proud: ["Selamat!", "Keren sekali", "Bangga lihatnya", "👏👏👏", "Kerja kerasnya terbayar", "Mantap, lanjutkan", "Hebat", "Panutan", "Luar biasa", "Inspiratif", "Aku saksinya, dia memang tekun", "Naik terus ya", "🔥", "Tidak mudah itu, salut", "Wah, selamat ya, ikut bangga"],
  tasty: ["Lapar", "Jam segini lihat begini, cobaan", "🤤", "Langsung cek isi dapur", "Mantap", "Sikat habis", "Mau dong", "Cocok sama kerupuk", "Tambah nasi satu", "Air liur tidak bisa bohong", "Diet mulai besok saja", "Aromanya sampai sini", "Undang-undang kalau masak"],
  beautiful: ["Cantik sekali", "Masyaallah, indahnya", "😍", "Seperti lukisan", "Mau ke sana", "Tenang lihatnya", "Bagus banget", "Indonesia memang tidak ada habisnya", "Simpan dulu, buat rencana liburan", "Wah", "Damai", "Cahayanya pas", "Betah aku kalau di situ"],
  plain: ["Menyimak", "Ikut baca komentar", "Semoga cepat ada jawabannya", "Bantu naikkan", "👍", "Infonya berguna", "Aku juga penasaran", "Terima kasih infonya", "Izin bagikan ya", "Nanti kukabari kalau dengar sesuatu", "Coba tanya {friend}, biasanya tahu", "Oke, dicatat"],
};
/** Short remarks that fit almost anything. */
export const ANY_COMMENTS = [
  "Sehat selalu ya", "Lama tidak kelihatan, apa kabar? => Baik, ayo ketemu kapan-kapan", "Mampir ke {city} dong", "Hadir", "Setuju", "Nah", "Suka", "Aku tag {friend} ya", "Kapan-kapan cerita lagi", "{Friend} harus lihat ini", "Salam dari {city}", "Baru buka, langsung lihat ini", "Betul", "Asyik", "Hehe", "😊", "🙌", "Semangat ya",
  "Ditunggu kelanjutannya", "Kok aku baru lihat ya", "Wah wah", "Ikut nimbrung", "Akhirnya muncul juga di beranda", "Salam buat keluarga", "Boleh juga nih", "Oalah", "Mantul", "Jos", "Sip lah", "Siap", "Tetap rendah hati", "Kapan ke sini lagi? => Bulan depan, insyaallah", "Jempol buat kamu", "Nice", "Lanjutkan", "Aku dukung", "Kabar baik ya semoga", "Wah, senangnya", "Tak kusangka", "Bisa begitu ya",
] as const;

/** A last sentence some people add. */
export const TONE_CLOSINGS: Record<Tone, readonly string[]> = {
  warm: ["Semoga harimu baik juga.", "Sudah, itu saja. Cuma ingin cerita.", "Salam hangat dari {city}.", "Kalian punya cerita serupa?", "Semoga kita semua sehat.", "Dicatat di sini biar tidak lupa."],
  funny: ["Sekian laporan {time}.", "Mohon tidak ditiru.", "Demikian, terima kasih.", "Ada yang senasib?", "{Friend}, jangan ketawa."],
  sad: ["Doanya ya, Teman-teman.", "Jaga diri kalian.", "Kabari yang jauh, siapa tahu mereka juga khawatir.", "Terima kasih sudah membaca."],
  proud: ["Pelan-pelan, yang penting jalan.", "Terima kasih buat yang ikut mendukung.", "Lanjut lagi besok.", "Boleh ya bangga sedikit.", "{Friend}, ini berkat kamu juga.", "Semoga bisa jadi penyemangat."],
  tasty: ["Kalian {day} ini makan apa?", "Ada yang mau ikut makan?", "Lain kali porsinya ditambah.", "Diet mulai Senin.", "Nasi hangat wajib hukumnya.", "Yang lagi lapar, maaf ya."],
  beautiful: ["Sampai ketemu lagi, {hometown}.", "Rasanya ingin berhenti lebih lama.", "Semoga kalian sempat ke sini.", "Tidak ada saringan warna, memang begini.", "Pulang dengan kepala lebih ringan."],
  plain: ["Terima kasih sebelumnya.", "Ditunggu masukannya ya.", "Kalau ada yang tahu, tulis di komentar.", "Bantu jawab ya.", "Pesan pribadi juga boleh."],
};

export const TONE_REACTIONS: Record<Tone, readonly (readonly [ReactionKind, number])[]> = {
  warm: [["like", 45], ["love", 38], ["care", 12], ["haha", 3], ["wow", 2]],
  funny: [["haha", 62], ["like", 28], ["love", 8], ["wow", 2]],
  sad: [["sad", 42], ["care", 34], ["like", 20], ["love", 4]],
  proud: [["love", 36], ["like", 46], ["wow", 14], ["care", 4]],
  tasty: [["like", 48], ["love", 32], ["wow", 17], ["haha", 3]],
  beautiful: [["love", 44], ["like", 34], ["wow", 22]],
  plain: [["like", 86], ["love", 7], ["care", 5], ["wow", 1], ["angry", 1]],
};
