/** Group chats. Letters are speakers; whoever joined the chat takes a letter for the length of one subject. */
export const GROUP_CHATS: readonly string[] = [
`A: Siapa yang bisa hadir {day}?
B: Hadir
C: Hadir, telat sedikit
D: Aku nyusul dari kantor
A: Konsumsi siapa?
B: Aku bawa {snack}
C: Aku minuman
D: Aku bawa diri
A: Bawa kursi sekalian ya
D: Siap, dua kursi`,
`A: (photo: meal) Sisa kemarin masih banyak
B: Kenapa aku tidak kebagian
C: Kamu pulang duluan
B: Kan ada istilah dibungkus
A: Besok kubawakan
D: Aku juga mau kalau begitu
A: Antre ya, tertib
C: Grup ini isinya makan terus
B: Memang itu tujuannya`,
`A: Pengingat iuran bulan ini
B: Sudah kutransfer tadi pagi
C: Astaga lupa
D: Bulan lalu juga lupa
C: Sekarang juga kukirim
A: Terima kasih, kas kita jadi cukup untuk sewa lapangan
B: Mantap Bendahara
D: Laporannya rapi terus, salut`,
`A: Besok jadi berangkat jam lima?
B: Jam lima PAGI?
A: Iya
C: Aku sudah pasang tiga alarm
D: Aku pasang satu, tapi ibuku
B: Itu yang paling ampuh
A: Kumpul di {place} ya
C: Siap
D: Jangan ada yang tidur lagi setelah balas "otw"
B: Kenapa pada lihat aku`,
`A: Ada ide hadiah buat {friend}?
B: Buku
C: Dia belum selesai baca buku tahun lalu
D: Tanaman?
B: Yang tahun lalu juga sudah layu
A: Jadi apa dong
C: Traktir {snack} sepuasnya
D: Itu sih kita yang mau
A: Setuju, dibungkus alasan ulang tahun`,
`A: Hujan deras, yang di luar hati-hati
B: Jalan dekat {place} tergenang
C: Aku masih di kantor, tunggu reda
D: Yang rumahnya aman bisa jadi tempat singgah
A: Rumahku terbuka, ada mi dan kopi
C: Meluncur kalau sudah agak reda
B: Kabari kalau sudah sampai ya semua
D: Sampai rumah, basah tapi selamat
A: Syukurlah`,
`A: Foto kemarin sudah kuunggah semua
B: Kenapa aku merem di semuanya
C: Konsisten itu namanya
D: Yang nomor tujuh bagus
A: Itu satu-satunya yang tidak goyang
B: Fotografernya siapa sih
A: Aku
B: Maksudku bagus sekali hasilnya`,
`A: Voting: Sabtu atau Minggu?
B: Sabtu
C: Minggu
D: Sabtu
A: Aku Minggu
B: Seri
C: Undang satu orang lagi
D: Atau suit
A: Baik, suit lewat pesan suara
B: Ini kenapa jadi serius sekali`,
`A: Ada yang lihat payung hijau?
B: Yang gagangnya kayu?
A: Iya
C: Kebawa aku, maaf
D: Payung itu sudah keliling tiga rumah
A: Biarkan saja, dia suka bertualang
C: Besok kukembalikan
B: Kalau besok hujan bagaimana
C: Lusa kukembalikan`,
`A: Bab empat sudah dibaca semua?
B: Sudah, kaget di akhir
C: Jangan bocorkan, aku baru bab dua
D: Tokoh pamannya mencurigakan
B: Nah kan
C: AKU BILANG JANGAN
A: Bahas lengkapnya {day} ya
D: Siapa bawa camilan?
C: Yang membocorkan`,
];
export const CHAT_NAMES = ["Keluarga Besar", "Panitia Tujuh Belasan", "Anak Kos Lantai Dua", "Futsal Malam", "Arisan Gang Melati", "Rencana Naik Gunung", "Klub Baca", "Teman Sebangku", "Grup Bekal Kantor", "Mudik Bareng", "Pengurus RT", "Tim Dokumentasi"] as const;
export const DEMO_CHAT_NAMES = ["Klub Baca Sabtu", "Futsal Kamis Malam", "Teman SMA"] as const;
