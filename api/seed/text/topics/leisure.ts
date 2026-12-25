import type { Topic } from "./topic.ts";

export const football: Topic = {
  tone: "funny", photos: ["football"], feelings: ["excited", "tired", "proud"],
  comments: ["Minggu depan main lagi? => Main, kurang satu kiper", "Lututnya aman?", "Aku nonton dari pinggir saja, sudah umur", "Skor akhirnya berapa? => Dihitung sampai lima, sisanya lupa", "Lapangan mana itu? => {Place}", "Mantap, jaga kekompakan"],
  stories: [
    { text: "{Team} menang [3-2|2-1|4-3] di menit terakhir! Yang mencetak gol {friend}, yang paling keras teriak tetangganya. Lapangan becek, kaus kaki sudah tidak ada warnanya.", comments: ["Gol terakhir itu gila", "Aku teriak sampai serak", "Kaus kakinya dicuci atau dikubur? => Direndam dulu, lihat perkembangannya"], tone: "proud", hours: [15, 22] },
    { text: "Main bola setelah [setahun|tiga tahun] libur. Pikiran umur dua puluh, napas umur enam puluh. Diganti di menit kesepuluh, disambut tepuk tangan.", comments: ["Sepuluh menit itu rekor", "Pemanasan dulu lain kali", "Besok pasti jalan seperti robot => Sudah mulai dari sekarang"] },
    { text: "Dicari: [kiper|bek kiri] untuk tim {team}. Syarat: datang tepat waktu, tidak menyalahkan lapangan, dan [rela patungan sewa|punya sepatu sendiri]. Main tiap {day} malam.", comments: ["Aku bisa kiper, tapi takut bola => Diterima, kami juga", "Tidak menyalahkan lapangan itu syarat terberat", "Lokasinya di mana?"], tone: "plain" },
    { text: "Kalah [0-4|1-5]. Tidak ada yang perlu disalahkan, kecuali yang tadi bilang \"santai, mereka lemah\". Kita tahu siapa kamu, {friend}.", comments: ["Namanya langsung disebut", "Bangkit lagi minggu depan", "Aku cuma memberi semangat => Semangatnya kebanyakan"], hours: [16, 23] },
    { text: "Anak-anak SSB latihan pagi, sepatunya ada yang kebesaran diganjal kaus kaki. Larinya tetap paling depan. Pelatihnya bilang bakat itu urusan nanti, yang penting datang.", comments: ["Pelatihnya keren", "Semoga ada yang mau sumbang sepatu => Sudah ada dua orang yang menghubungi, terima kasih", "Semangat adik-adik"], tone: "warm", hours: [6, 12] },
    { text: "Nonton bareng di [pos ronda|rumah {friend}]. Layar dari seprai, proyektor pinjaman, komentatornya [empat orang sekaligus|bapak-bapak satu gang]. Suaranya lebih ramai dari stadion.", comments: ["Seprai motif bunga, pemainnya jadi wangi", "Kenapa aku tidak dikabari", "Komentator gratis paling seru"], hours: [18, 23], photos: ["village"] },
  ],
};

export const sports: Topic = {
  tone: "proud", photos: ["road", "village", "lake", "riceTerraces"], feelings: ["proud", "tired", "excited"],
  comments: ["Konsisten terus", "Ikut dong lain kali => Ayo, kumpul jam setengah enam", "Pelan tapi jalan", "Jaraknya jauh juga ya", "Aku niat dari bulan lalu, belum berangkat juga", "Rutenya aman buat pemula? => Aman, datar semua"],
  stories: [
    { text: "Lari pagi [5|7|10] km. Yang berat bukan kilometer terakhir, tapi [bangun dari kasur|memakai kaus kaki]. Matahari baru naik, jalan masih basah, [tukang sayur|penjaga sekolah] sudah menyapa.", comments: ["Bangun dari kasur itu setengah lomba", "Pace berapa? => Pace ngobrol, yang penting senyum", "Tukang sayurnya lebih rajin dari kita"], hours: [5, 10] },
    { text: "Gowes ke {place} bareng komunitas. Berangkat [dua belas|delapan] orang, sampai semua, pulangnya sepedaku dinaikkan ke mobil bak karena rantai putus. Tetap dihitung selesai, kan?", comments: ["Dihitung, sah", "Rantainya sudah beres? => Sudah, sekalian ganti baru", "Mobil bak itu bagian dari petualangan"], tone: "funny" },
    { text: "Ikut lomba lari pertama. Target: tidak jadi yang terakhir. Hasil: [nomor dua dari belakang|disalip nenek berkebaya]. Target tercapai, hati gembira.", comments: ["Neneknya kelas berapa itu", "Medalinya sama kok", "Tahun depan nomor tiga dari belakang => Pelan-pelan, jangan ambisius"], tone: "funny" },
    { text: "Badminton {time}: raket pinjaman, net agak melorot, lawannya anak SMP. Kami [kalah telak|dibimbing]. Terima kasih, Adik-adik.", comments: ["Anak SMP sekarang smesnya mengerikan", "Dibimbing, haha", "Raketku pecah minggu lalu, jadi ikut merasakan"], tone: "funny", photos: ["village"] },
    { text: "Tiga puluh hari berturut-turut jalan kaki [setengah jam|enam ribu langkah]. Tidak ada yang berubah drastis, cuma sekarang aku tahu nama semua kucing di jalan ini.", comments: ["Perubahan yang paling berarti", "Kucing favoritmu yang mana? => {Cat}, yang duduk di pagar", "Aku mulai besok, serius"], tone: "warm", photos: ["village", "cat"] },
    { text: "Belajar renang di umur [tiga puluh dua|empat puluh]. Hari ini bisa mengapung sepuluh detik. Pelatihnya bertepuk tangan, anak-anak kecil di sebelah ikut bertepuk tangan.", comments: ["Tidak ada kata terlambat", "Sepuluh detik hari ini, besok semenit", "Keren, aku masih takut air => Aku juga dulu, coba pelan-pelan"], tone: "proud", photos: ["lake"] },
  ],
};

export const hiking: Topic = {
  tone: "beautiful", photos: ["mountain", "waterfall", "lake", "road"], feelings: ["happy", "grateful", "tired"],
  comments: ["Jalurnya bagaimana, licin? => Agak licin setelah pos dua, bawa tongkat", "Bawa turun sampahnya ya => Pasti, dua kantong penuh", "Dingin sekali kelihatannya", "Kapan aku diajak", "Pemandangannya sepadan sama capeknya", "Naik hari apa biar tidak ramai? => Selasa atau Rabu"],
  stories: [
    { text: "Berangkat jam dua pagi, sampai puncak pas langit mulai [oranye|merah muda]. Tidak ada yang bicara selama sepuluh menit. Cuma suara angin dan [termos dibuka|napas yang masih ngos-ngosan].", comments: ["Sepuluh menit yang diingat lama", "Aku bisa dengar anginnya dari sini", "Suhunya berapa? => Sekitar tujuh derajat, jari sampai kaku"] },
    { text: "Tenda berdiri, api kecil menyala, mi rebus rasa {dish} [hampir jadi|sudah habis]. Besok pagi baru turun. Sinyal cuma ada di batu besar ini, jadi maaf kalau balasnya lama.", comments: ["Batu besar itu paling berjasa", "Selamat istirahat, jaga badan", "Mi rebus di gunung tidak ada tandingannya"], hours: [16, 22], photos: ["mountain"] },
    { text: "Air terjun ini [empat puluh menit|satu jam] jalan kaki dari desa terakhir. Penunjuk jalannya Pak {friend}, umur enam puluh, pakai sandal jepit, kami yang bersepatu mahal ditunggu terus.", comments: ["Sandal jepit mengalahkan semuanya", "Airnya dingin? => Dingin, langsung segar", "Masukannya bayar? => Seikhlasnya untuk warga"], photos: ["waterfall"], tone: "funny" },
    { text: "Batal sampai puncak karena [kabut tebal|badai]. Turun dari pos tiga dengan perasaan campur aduk. Gunungnya tidak ke mana-mana, kita yang harus pulang.", comments: ["Keputusan yang benar", "Pulang selamat itu puncaknya", "Bulan depan coba lagi? => Pasti, kalau cuacanya baik"], tone: "warm", photos: ["mountain"] },
    { text: "Daftar bawaan naik gunung versi orang yang pernah lupa: jas hujan, senter, baterai cadangan, kaus kaki kering dua pasang, dan [sendok|korek]. Yang terakhir itu pernah bikin kami makan pakai tutup botol.", comments: ["Tutup botol, kreatif sekali", "Disimpan buat bulan depan", "Tambah kantong sampah => Betul, wajib"], tone: "funny", photos: ["mountain"] },
  ],
};

export const music: Topic = {
  tone: "warm", photos: ["desk", "coffee", "village"], feelings: ["happy", "excited"],
  comments: ["Rekam dong, mau dengar => Nanti kalau sudah tidak fals", "Kapan manggung lagi?", "Kunci gitarnya apa saja? => Cuma empat, G C D Em", "Suaranya enak didengar", "Latihan terus, sudah kedengaran bedanya"],
  stories: [
    { text: "Jari kiri sudah kapalan, tetangga sudah hafal lagunya, akhirnya perpindahan kunci [F|B minor] lancar juga. Butuh [tiga bulan|sepuluh minggu].", comments: ["Kunci F itu gerbang neraka gitaris pemula", "Selamat, tetangganya juga selamat", "Lagu berikutnya apa?"], tone: "proud" },
    { text: "Kelompok angklung RW latihan perdana. Yang pegang nada sol [ketinggalan|datang telat], jadi lagunya bolong di tengah. Entah kenapa jadi lucu dan kami ulang terus.", comments: ["Nada sol, ditunggu warga", "Kapan tampil? => Akhir bulan, di balai warga", "Seru sekali kedengarannya"], tone: "funny", photos: ["village"] },
    { text: "Manggung kecil di kedai {place}. Penonton [sebelas|sembilan] orang, empat di antaranya keluarga sendiri. Tepuk tangannya tetap yang paling hangat.", comments: ["Aku termasuk yang bukan keluarga, bagus kok", "Mulai dari sebelas orang dulu", "Berikutnya kabari jauh hari ya => Siap, tempat duduk depan untukmu"], tone: "proud", hours: [19, 23], photos: ["coffee"] },
    { text: "Nemu kaset [Bapak|Paman] di lemari. Pitanya kusut, diputar pakai pulpen, dan masih bunyi. Suaranya pecah sedikit, tapi Bapak ikut nyanyi dari dapur.", comments: ["Teknik pulpen tidak pernah gagal", "Bagian ikut nyanyi dari dapur bikin senyum", "Simpan baik-baik kasetnya"], tone: "warm", photos: [] },
    { text: "Cari teman main musik di {city}: ada gitar, ada [kajon|keyboard], belum ada yang berani nyanyi. Tidak perlu jago, yang penting [tidak malu fals|mau latihan].", comments: ["Aku berani nyanyi, tapi kalian yang tanggung akibatnya => Diterima", "Ada tempat latihannya? => Garasi rumah, sudah izin tetangga", "Menyimak, siapa tahu cocok"], tone: "plain" },
  ],
};

export const photography: Topic = {
  tone: "beautiful", photos: ["beach", "city", "lake", "flowers", "riceTerraces", "train", "kites"], feelings: ["happy", "grateful"],
  comments: ["Warnanya bagus sekali", "Pakai kamera apa? => Ponsel saja, sabar menunggu cahayanya", "Izin jadikan latar layar ya => Silakan, dengan senang hati", "Komposisinya enak dilihat", "Di mana ini? => {Place}", "Teduh sekali lihatnya"],
  stories: [
    { text: "Berhenti sebentar di pinggir jalan demi langit ini. Terlambat sepuluh menit, tidak menyesal sama sekali.", comments: ["Berhenti yang tepat", "Langit tidak pernah minta ditunggu, tapi pantas ditunggu", "Sepuluh menit yang terpakai baik"], photos: ["road", "riceTerraces", "lake"], hours: [16, 19] },
    { text: "Kota habis hujan: lampu jadi dua kali lebih banyak karena ada di jalan juga.", comments: ["Kalimatnya sebagus fotonya", "Aku paling suka kota jam segini", "Pantulan itu gratis dan indah"], photos: ["city"], hours: [18, 23] },
    { text: "Belajar motret pagi-pagi. [Dua puluh|Tiga puluh] jepretan, satu yang [layak|tidak goyang]. Tapi yang satu itu bikin aku senyum sampai siang.", comments: ["Satu yang bagus sudah cukup", "Prosesnya yang penting", "Yang goyang juga unggah dong, mau lihat"], hours: [6, 13], photos: ["riceTerraces", "flowers", "lake"], tone: "proud" },
    { text: "Bunga di pot depan mekar semua dalam satu malam. Tidak pakai pengumuman, tidak minta dilihat. Ya sudah, aku saja yang mengumumkan.", comments: ["Terima kasih pengumumannya", "Cantik sekali warnanya", "Bunga apa ini? => Kata Ibu kamboja, dari setek tetangga"], photos: ["flowers"] },
    { text: "Dari jendela kereta, {time}. Kacanya agak kotor, tapi sawahnya tidak peduli.", comments: ["Sawahnya memang tidak pernah peduli, tetap cantik", "Rute mana? => Arah {hometown}, sisi kiri", "Selalu pilih kursi dekat jendela"], photos: ["train", "riceTerraces"], hours: [6, 18] },
    { text: "Senja di {place}. Ada bapak penjual jagung yang bilang, \"Setiap hari beda, Mas, saya sudah lihat ribuan.\" Iri juga sama kantornya.", comments: ["Kantor terbaik di dunia", "Jagungnya beli tidak? => Dua, yang pedas manis", "Ribuan senja, luar biasa"], photos: ["beach", "lake"], hours: [17, 21] },
  ],
};
