/**
 * Conversations between A and B, one message per line. Templates as in topic.ts; the same "{word}" keeps its value through the chat.
 * "(photo: scene)" sends a generated picture along with the text.
 */
export const DIRECT_CHATS: readonly string[] = [
`A: {Day} ini jadi ke [pasar|rumah {friend}]?
B: Jadi dong
B: Jam berapa?
A: Jam [delapan|sembilan] aja, jangan kesiangan
B: Aku jemput ya
A: Siap, aku tunggu di depan gang
B: Bawa payung, mendung nih
A: Oke makasih sudah diingatkan`,
`A: Eh kemarin titipanku sudah sampai belum?
B: Yang mana ya
A: Kotak cokelat, isinya {cake}
B: OH itu dari kamu
B: Sudah habis 😂
A: Hah cepat banget
B: Satu rumah rebutan, enak soalnya
A: Syukurlah, nanti kubuatkan lagi
B: Ditunggu dengan sangat sabar`,
`A: Kamu masih punya [bor|tangga|obeng besar] tidak?
B: Masih, kenapa?
A: Mau pinjam, rak dinding lepas
B: Ambil aja, aku di rumah sampai sore
A: Setengah jam lagi ke situ ya
B: Oke, sekalian ngopi
A: Nah itu niat utamanya
B: Sudah kuduga`,
`A (student): Tugas kelompok bagianmu sudah?
B: Setengah jalan
A: Dikumpulkan besok lho
B: Iya iya malam ini selesai
A: Butuh bantuan?
B: Bagian grafiknya aku bingung
A: Kirim aja datanya, aku yang bikin
B: Penyelamat
B: Traktir {snack} deh
A: Dicatat ya, ada bukti tertulis`,
`A: (photo: cat) Lihat kelakuannya
B: Ya ampun {cat} 😂
B: Itu bantal baru kan?
A: Baru kemarin beli
A: Sekarang resmi milik dia
B: Selamat, kamu tidur di lantai
A: Memang sudah begitu dari dulu
B: Kapan aku boleh main ke sana?
A: Kapan aja, dia juga suka tamu yang bawa ikan`,
`A: Kereta jam berapa besok?
B: Jam [enam lima belas|tujuh kurang sepuluh]
A: Gerbong berapa?
B: Tiga, kursi dekat jendela
A: Licik
B: Siapa cepat dia dapat
A: Nanti gantian ya di setengah perjalanan
B: Boleh, asal kamu yang bawa bekal
A: Deal, {dish} ya
B: Setuju tanpa syarat`,
`A: Gimana wawancaranya?
B: Baru keluar ruangan
A: Terus terus
B: Deg-degan tapi lancar kayaknya
B: Pewawancaranya ramah
A: Wah bagus dong
B: Katanya dikabari minggu depan
A: Kudoakan ya
B: Makasih, kemarin latihan sama kamu ngaruh banget
A: Itu semua usahamu sendiri kok`,
`A: Di rumahmu hujan?
B: Deras dari jam [tiga|empat]
B: Selokan depan sudah hampir penuh
A: Motornya sudah dinaikkan?
B: Sudah, sekarang lagi angkat karpet
A: Kabari kalau butuh bantuan, aku bisa ke sana
B: Makasih, sejauh ini aman
A: Oke, ponselnya jangan sampai mati ya
B: Siap, sudah kuisi penuh`,
`A: Resep {dish} yang kemarin boleh minta?
B: Boleh, tapi takarannya ngawur ya
A: Yang penting ada gambaran
B: Bawang merah delapan, bawang putih empat, cabai sesuka hati
B: Tumis sampai harum, masukkan santannya terakhir
A: Apinya?
B: Kecil terus, jangan ditinggal nonton
A: Kok tahu aja
B: Pengalaman pahit
A: Oke kucoba {day}, nanti kukirim fotonya`,
`A: Selamat ulang tahun! 🎉
B: Waaah makasih
B: Kamu yang pertama lho
A: Sengaja pasang alarm
B: Serius? Terharu
A: Semoga sehat, lancar semuanya
B: Amin amin
A: Jadi, traktirannya kapan?
B: Nah ketahuan maksud aslinya
A: Hahaha {snack} aja cukup`,
`A: Lapangan sudah dipesan?
B: Sudah, {day} jam delapan malam
A: Kurang berapa orang?
B: Dua, sama kiper
A: {Friend} bisa katanya
B: Mantap, kiper?
A: Kamu
B: Jangan aku terus dong
A: Kemarin bagus kok, cuma kebobolan lima
B: Itu sindiran ya`,
`A: Aku lihat barang yang kamu jual, masih ada?
B: Masih, minat?
A: Minat, boleh kurang sedikit?
B: Buat kamu boleh lah
A: Kondisinya gimana?
B: Bagus, ada lecet sedikit di belakang
A: Tidak masalah
A: Besok kuambil sore ya
B: Oke kusimpan dulu, jangan sampai batal
A: Aman, sudah kucatat`,
`A: Lagi apa?
B: Rebahan
A: Sama
B: Produktif sekali kita
A: Mau nonton bareng tidak nanti malam?
B: Film apa?
A: Yang lucu aja, kepala lagi penuh
B: Setuju
B: Aku bawa camilan
A: Aku siapkan tikar dan niat`,
`A: (photo: mountain) Sampai juga
B: WAH
B: Berapa jam naiknya?
A: Enam jam, yang satu jam istirahat
B: Dingin?
A: Banget, jari susah ngetik ini
B: Hati-hati turunnya
A: Siap, besok pagi baru turun
B: Kabari kalau sudah di bawah ya
A: Pasti`,
`A: Ibu gimana kabarnya?
B: Sudah membaik, makan sudah mau
A: Syukurlah
A: Aku kepikiran terus dari kemarin
B: Makasih ya, dia juga tanya kamu
A: Sabtu aku jenguk boleh?
B: Boleh banget, dia pasti senang
A: Mau dibawakan apa?
B: Tidak usah repot, datang aja
A: Bubur kacang hijau ya, beliau suka itu
B: Kamu masih ingat aja`,
`A: Tolong cek pesanan nomor [17|24|31] ya
B: Yang ke {city}?
A: Iya, pembelinya tanya terus
B: Sudah kukirim tadi pagi
B: Resinya sebentar kufoto
A: Siap makasih
B: Itu yang isinya dua atau tiga?
A: Tiga, satu bonus
B: Aman, sudah kumasukkan semua
A: Terbaik memang`,
`A: Buku yang kupinjam belum selesai, boleh seminggu lagi?
B: Boleh, santai aja
B: Sudah sampai mana?
A: Bab yang mercusuarnya mati lampu
B: Ooooh bagian itu
A: Jangan bocorkan apa-apa
B: Aku cuma mau bilang siapkan tisu
A: ITU SUDAH BOCORAN
B: Hahaha maaf`,
`A: Rapat besok jadi jam berapa?
B: Mundur ke jam sepuluh
A: Syukur, laporannya belum rapi
B: Bagian mana?
A: Tabel yang halaman empat
B: Kirim ke aku, kubantu rapikan
A: Makasih banyak
B: Sama-sama, besok ingatkan aku bawa kabel ya
A: Oke kucatat`,
`A: Kamu ingat warung {snack} dekat sekolah dulu?
B: Ingat lah, langganan
A: Tadi aku lewat, masih buka
B: SERIUS
A: Bapaknya tanya kabar kita
B: Masih hafal muka kita ya
A: Katanya yang dulu suka utang siapa
B: Kamu
A: Kamu
B: Ya sudah, kita ke sana lunasi bareng`,
`A: Tanamanku layu lagi 😢
B: Kirim fotonya
A: (photo: garden) Yang pojok kiri
B: Itu kebanyakan air kayaknya
A: Padahal niatnya sayang
B: Sayangnya dikurangi, siramnya dua hari sekali aja
A: Oke
B: Potong daun yang kuning juga
A: Baik Dokter Tanaman
B: Konsultasi bayar pakai cabai`,
`A: Mau pulang kampung kapan?
B: Akhir bulan kayaknya
A: Naik apa?
B: Kereta kalau dapat tiket
A: Bareng yuk, aku juga mau
B: Asyik, ada teman ngobrol
A: Kamu yang ngobrol, aku yang tidur
B: Seperti biasa
A: Nanti malam aku cek tiketnya
B: Oke kabari harganya`,
`A: Aku nyasar
B: Hah di mana?
A: Kalau tahu namanya bukan nyasar
B: Lihat sekitar ada apa?
A: Masjid cat hijau, tukang tambal ban, ayam
B: Oh itu dekat {place}
B: Lurus aja sampai lampu merah, belok kiri
A: Oke jalan
A: Ketemu! Itu kamu yang pakai sarung?
B: Iya cepat sini, nasinya keburu dingin`,
`A (parent): Anakku hari ini masuk sekolah pertama kali
B: Wah selamat! Nangis?
A: Aku yang nangis
B: Hahaha sudah kutebak
A: Dia malah dadah lalu lari
B: Berarti siap
A: Iya, yang belum siap malah aku
B: Pelan-pelan, nanti juga terbiasa
A: Makasih ya sudah dengar curhat pagi-pagi`,
`A: Motorku tidak mau nyala
B: Bensinnya?
A: Ada
B: Akinya?
A: Entah
B: Coba diengkol
A: ...
A: Nyala
B: Biayanya satu gelas kopi
A: Bengkel termurah di {city}`,
`A: Kamu punya nomor tukang [listrik|ledeng|atap]?
B: Ada, langgananku, orangnya jujur
A: Boleh minta?
B: Sebentar kucari
B: Bilang aja dari aku, biasanya cepat datang
A: Biayanya kira-kira berapa?
B: Waktu itu seratus lima puluh sudah sama bahan
A: Oh masih masuk
A: Makasih banyak ya
B: Sama-sama, semoga cepat beres`,
`A: (photo: beach) Harusnya kamu ikut
B: Jahat, aku lagi rapat
A: Anginnya enak lho
B: Tolong berhenti
A: Kelapa mudanya juga
B: Aku blokir ya
A: Oleh-oleh mau apa?
B: ...baik, tidak jadi kublokir
B: Kerupuk ikan dua bungkus
A: Dicatat, Yang Mulia`,
`A: Sudah coba lari lagi?
B: Tadi pagi, 3 km
A: Keren, kemarin katanya cuma mau 1
B: Kebablasan ngobrol sama bapak-bapak di jalan
A: Itu memang trik terbaik
B: Minggu ikut yuk
A: Jam berapa?
B: Setengah enam
A: ...sore?
B: PAGI
A: Kupikir-pikir dulu`,
`A: Maaf ya kemarin aku agak ketus
B: Tidak apa-apa, aku paham kamu capek
A: Tetap tidak enak rasanya
B: Sudah kulupakan kok
A: Kamu baik banget
B: Lain kali cerita aja kalau lagi berat
A: Iya, makasih
B: Mau ditemani makan malam?
A: Mau`,
`A: How was your first day at work?
B: Good! Tired but good
A: Nice people?
B: Very. One of them is also from {city}
A: No way
B: We talked about {snack} for twenty minutes
A: So you worked for how long?
B: Let's not talk about that 😂
A: Proud of you
B: Thank you, dinner on Friday?
A: Yes please`,
`A: Proyektornya bisa dipinjam untuk {day}?
B: Bisa, acara apa?
A: Nonton bareng anak-anak gang
B: Wah seru, layarnya?
A: Seprai
B: Klasik
A: Kamu datang juga ya
B: Datang dong, sekalian jadi operator
A: Mulai jam tujuh habis magrib
B: Siap, aku bawa kabel panjang`,
`A: Kopi enak di {city} di mana sih?
B: Mau yang ramai atau sepi?
A: Sepi, mau baca
B: Coba yang dekat {place}, masuk gang sedikit
A: Buka dari pagi?
B: Jam delapan
B: Pesan yang tubruk, jangan yang susu
A: Kenapa yang susu?
B: Kemanisan, percayalah
A: Oke kuikuti kata ahlinya`,
`A: Hasil sidangnya gimana???
B (student): LULUS
A: AAAAA SELAMAT
B: Tanganku masih gemetar
A: Revisi banyak?
B: Sedikit, dua minggu cukup
A: Kamu hebat
B: Makasih sudah menemani revisi sampai jam dua pagi
A: Aku cuma mengirim stiker semangat
B: Stikernya berpengaruh besar`,
`A: Kamu lihat dompetku tidak? Kayaknya ketinggalan di rumahmu
B: Sebentar kucari
B: Warna apa?
A: Cokelat tua
B: Ketemu, di bawah bantal kursi
A: Syukurlah
A: Isinya cuma dua puluh ribu sih
B: Sekarang delapan belas
A: Hei
B: Ongkos penyimpanan 😂
A: Besok kuambil ya`,
`A: Bikin acara kecil buat {friend} yuk, dia mau pindah
B: Setuju, kapan?
A: {Day} malam di rumahku
B: Aku urus makanan
A: Aku undang yang lain
B: Kejutan atau tidak?
A: Kejutan, jadi jangan keceplosan
B: Kok lihat akunya begitu
A: Tahun lalu siapa yang bocor
B: Baik, kali ini aku diam`,
];
