import type { Topic } from "./topic.ts";

export const commuting: Topic = {
  tone: "plain", photos: ["train", "city", "road"], feelings: ["tired", "grateful"],
  comments: ["Semangat, sebentar lagi sampai", "Rutenya sama, mungkin kita pernah satu gerbong", "Berangkat jam berapa biasanya? => Jam lima lewat seperempat, kalau telat sepuluh menit saja sudah penuh", "Pulang pergi berapa jam? => Tiga jam kalau lancar", "Sabar, ini ujian harian kita semua", "Aku sudah pindah ke sepeda, lebih waras"],
  stories: [
    { text: "Kereta {time} [penuh|padat merayap]. Bapak di sebelah berdiri sambil tidur, tidak jatuh sama sekali. Itu bukan bakat, itu pengalaman bertahun-tahun.", comments: ["Level tertinggi penglaju", "Aku baru sampai tahap tidur sambil duduk", "Hormat buat bapaknya"], tone: "funny", photos: ["train"] },
    { text: "Ada yang jatuhkan dompet di peron. Isinya [foto keluarga dan kartu pelajar|uang belanja dan resep obat]. Sudah dititipkan ke petugas. Kalau kenal pemiliknya, tolong kabari ya. Stasiun {station}, sekitar jam tujuh.", comments: ["Aku bagikan ya, semoga cepat ketemu", "Terima kasih sudah jujur", "Sudah ada kabar? => Sudah diambil pemiliknya tadi siang, lega"], tone: "warm", hours: [7, 21] },
    { text: "Dari {city} ke kantor cuma [dua belas|sembilan] kilometer. Waktu tempuh: [satu setengah jam|satu jam dua puluh menit]. Aku sudah hafal semua spanduk di jalan ini.", comments: ["Spanduk mana yang paling bagus? => Yang jual pagar, desainnya niat", "Itu kalau jalan kaki sampai duluan", "Sama, playlist-ku sudah tiga kali putar ulang"], tone: "funny", who: "worker", hours: [6, 20], photos: ["city", "road"] },
    { text: "Ban bocor di tengah jalan, [hujan pula|jam masuk tinggal dua puluh menit]. Tukang tambalnya tidak mau dibayar lebih, malah nawarin [gorengan|teh hangat]. Terlambat, tapi hatinya tidak jadi rusak.", comments: ["Orang baik selalu ada di jalan", "Alhamdulillah ketemu tukang tambal dekat situ", "Bosnya marah tidak? => Ketawa malah, dia juga pernah"], tone: "warm", photos: ["road"] },
    { text: "Tips kecil buat yang baru mulai naik kereta tiap hari: berdiri dekat pintu yang nanti [tidak dibuka|dekat tangga], tas di depan, dan jangan lupa turun. Yang terakhir itu serius, aku kebablasan dua stasiun.", comments: ["Yang terakhir paling penting", "Kebablasan karena tidur atau main ponsel? => Dua-duanya", "Catat, besok hari pertamaku => Semangat, nanti juga terbiasa"], tone: "funny", photos: ["train"] },
    { text: "Pulang lebih awal, jalanan [lengang|sepi], langit masih terang. Jarang-jarang. Rasanya seperti menemukan uang di saku celana lama.", comments: ["Perumpamaannya pas sekali", "Nikmati, besok belum tentu begini", "Mampir beli gorengan jangan lupa"], hours: [15, 18], tone: "beautiful" },
    { text: "Helm [ketinggalan|tertukar] di parkiran, warna dan stikernya persis sama. Pemilik helm satunya, kalau baca ini, punyaku yang ada bau minyak anginnya.", comments: ["Ciri khasnya kuat sekali", "Semoga tertukar kembali dengan selamat", "Aku ketawa di bagian minyak angin"], tone: "funny", photos: [] },
  ],
};

export const work: Topic = {
  tone: "plain", photos: ["desk", "coffee"], feelings: ["tired", "excited", "grateful", "proud"],
  comments: ["Semangat, istirahat juga jangan lupa", "Relate banget", "Yang penting gajian tepat waktu", "Sama, di sini juga begitu", "Pelan-pelan, satu-satu dulu", "Kerjanya di bidang apa? => {Job}"],
  stories: [
    { text: "Rapat satu jam yang [sebenarnya bisa jadi satu pesan|kesimpulannya: nanti rapat lagi]. Tapi camilannya enak, jadi impas.", comments: ["Camilan penentu kualitas rapat", "Kesimpulan paling konsisten sedunia", "Kantor kita jangan-jangan sama"], tone: "funny", who: "worker", hours: [10, 18] },
    { text: "Hari pertama di tempat kerja baru. Sudah [salah masuk ruangan|salah panggil nama orang] dua kali, sudah dapat teman makan siang satu. Lumayan untuk permulaan.", comments: ["Selamat, semoga betah", "Teman makan siang itu pencapaian besar", "Minggu depan sudah hafal semua => Amin, semoga cepat"], tone: "warm", who: "worker", feelings: ["excited", "happy"] },
    { text: "[Lima|Tujuh|Sepuluh] tahun kerja di tempat yang sama. Masuk waktu mesinnya masih berisik, sekarang yang berisik anak-anak magang nanya ini itu. Senang bisa jadi tempat bertanya.", comments: ["Panutan, terima kasih ilmunya dulu", "Setia sekali, selamat", "Anak magangnya beruntung"], tone: "proud", who: "worker" },
    { text: "Belajar bilang \"tidak sanggup kalau besok, bisanya {day}\" ke atasan. Ternyata dijawab \"oke\". Selama ini aku takut sama apa?", comments: ["Ini perlu dipajang di dinding", "Aku masih latihan di depan cermin", "Batas yang sehat, bagus"], tone: "proud", who: "worker" },
    { text: "Lowongan di tempat kami: bagian [gudang|administrasi|pelayanan pelanggan], penempatan {city}. Yang penting teliti dan mau belajar. Tanya-tanya boleh lewat pesan.", comments: ["Bisa untuk lulusan baru? => Bisa, ada pelatihan dua minggu", "Aku teruskan ke adikku ya", "Sampai kapan bukanya? => Akhir bulan ini"], tone: "plain", photos: [] },
    { text: "Kerja dari rumah: laptop di meja makan, [kucing di atas papan ketik|anak minta gambar dinosaurus], tetangga ngebor tembok. Produktif dengan caranya sendiri.", comments: ["Tetangga ngebor itu bagian dari paket", "Dinosaurusnya jadi digambar? => Jadi, dua ekor", "Kucingnya sudah kirim surel berapa?"], tone: "funny", who: "worker", photos: ["desk", "cat"] },
    { text: "Laptop mati pas laporan tinggal satu halaman. Untung [kebiasaan simpan tiap lima menit|ada salinannya]. Buat yang belum simpan pekerjaannya: simpan sekarang.", comments: ["Langsung simpan barusan", "Trauma lama terbangun lagi", "Terima kasih sudah mengingatkan"], tone: "plain", photos: ["desk"] },
  ],
};

export const rain: Topic = {
  tone: "sad", photos: ["rain", "flood", "village"], feelings: ["sad", "tired", "grateful"],
  comments: ["Di sini juga hujan dari tadi", "Hati-hati di jalan ya", "Semoga cepat reda", "Jaga diri semuanya", "Daerah mana ini? => {City}, dekat sungai", "Kalau butuh bantuan kabari ya => Terima kasih banyak, sejauh ini aman"],
  stories: [
    { text: "Air sudah [semata kaki|sebetis] di gang depan. Motor sudah dipindah ke tempat tinggi, barang elektronik naik ke atas lemari. Semoga tidak naik lagi. Yang rumahnya lebih rendah, ayo kabari kalau perlu dibantu angkat barang.", comments: ["Di rumahku lantai dua kosong, silakan ke sini => Terima kasih, semoga tidak sampai mengungsi", "Listriknya dimatikan dulu, hati-hati", "Semoga cepat surut, kami doakan dari {city}"], photos: ["flood"] },
    { text: "Alhamdulillah sudah surut. Sekarang bagian [ngepel lumpur|jemur kasur]. Satu gang keluar semua bawa sekop dan sapu, ada yang bawa pisang goreng. Capek, tapi tidak sendirian.", comments: ["Gotong royong begini yang bikin kuat", "Pisang gorengnya penyelamat", "Salut buat warga sana"], tone: "warm", photos: ["flood", "village"], feelings: ["grateful", "tired"] },
    { text: "Jemuran sudah [kering|hampir kering], ditinggal lima menit, hujan. Langit seperti menunggu aku lengah.", comments: ["Hujan tahu jadwal jemuran kita", "Sudah tiga hari begini terus di sini", "Cucian yang sama dicuci dua kali => Tiga kali malah"], tone: "funny", photos: ["rain"] },
    { text: "Hujan {time} bikin ingat masa kecil: main bola di lapangan becek, pulang dimarahi, lalu dibuatkan [teh manis|mi kuah]. Dimarahi sambil disayang.", comments: ["Bagian dimarahi sambil dihandukin itu lho", "Kangen masa itu", "Anak sekarang masih main hujan tidak ya? => Anak tetanggaku masih, barusan lewat"], tone: "warm", photos: ["rain"], feelings: ["loved", "grateful"] },
    { text: "Info jalan: {place} tergenang, motor masih bisa lewat pelan-pelan, mobil kecil sebaiknya [putar balik|cari jalan lain]. Update sekitar sepuluh menit lalu.", comments: ["Makasih infonya, hampir lewat sana", "Kalau lewat jalan atas aman? => Aman, cuma agak padat", "Bantu bagikan"], tone: "plain", photos: ["flood"] },
    { text: "Suara hujan di atap seng itu [obat tidur|musik] terbaik. Besok libur pula. Selamat istirahat semuanya.", comments: ["Atap seng memang beda", "Tidur nyenyak", "Jangan lupa cek ember bocor => Sudah siap dua ember, haha"], tone: "beautiful", hours: [20, 23], photos: ["rain"], feelings: ["happy", "grateful"] },
    { text: "Dapur umum di balai warga butuh [beras dan telur|selimut anak dan air minum]. Yang mau titip bisa lewat {friend} atau langsung datang. Malam ini kita giliran masak.", comments: ["Aku antar beras sore ini => Terima kasih banyak, ditunggu", "Bisa titip uang saja? => Bisa, nanti dicatat dan diumumkan", "Besok aku ikut masak"], tone: "sad", photos: ["flood", "meal"] },
  ],
};

export const neighborhood: Topic = {
  tone: "warm", photos: ["village", "market", "kites"], feelings: ["happy", "grateful"],
  comments: ["Kompak terus warganya", "Kapan ya di tempatku begini", "Ini di RT berapa? => RT lima, dekat musala", "Senang lihatnya", "Rindu suasana kampung", "Aku menyusul bawa minum ya => Siap, ditunggu"],
  stories: [
    { text: "Kerja bakti {day} ini: selokan bersih, pos ronda dicat ulang, dan [Pak RT|bapak-bapak] ketahuan lebih lama ngopi daripada nyapu. Semua dimaafkan.", comments: ["Ngopi itu bagian pengawasan", "Warna catnya bagus => Pilihan ibu-ibu, tentu saja", "Tahun depan aku ikut, janji"], tone: "funny", hours: [8, 17] },
    { text: "Tetangga baru pindah dari {hometown}, bawa oleh-oleh satu kardus untuk satu gang. Kami balas dengan {dish}. Belum hafal namanya, sudah tahu makanan kesukaannya.", comments: ["Cara kenalan paling Indonesia", "Selamat datang buat tetangga barunya", "Semoga betah ya"], photos: ["village"] },
    { text: "Jadwal ronda malam ini: aku, {friend}, dan [termos kopi|kartu domino]. Yang mau menemani boleh, yang mau bawa [singkong rebus|gorengan] sangat boleh.", comments: ["Singkong menyusul jam sepuluh", "Dominonya jangan sampai lupa ronda => Tiap satu jam keliling kok, tenang", "Semangat penjaga kampung"], hours: [17, 23], tone: "funny" },
    { text: "Persiapan lomba tujuh belasan mulai ramai. Panitia butuh [karung goni|kerupuk ukuran besar] dan orang yang [rela jadi wasit|tidak gampang ngambek]. Daftar ke {friend} ya.", comments: ["Aku daftar tarik tambang", "Wasit balap karung siap", "Hadiahnya apa tahun ini? => Masih rahasia, yang jelas ada ember"], tone: "funny" },
    { text: "Anak-anak sore ini main layangan di lapangan belakang. Satu putus, sepuluh yang mengejar. Aku nonton dari pinggir, dalam hati ikut lari.", comments: ["Mengejar layangan putus itu olahraga nasional", "Ikut lari beneran saja", "Fotonya bikin kangen"], hours: [15, 18], photos: ["kites"], tone: "beautiful" },
    { text: "Perpustakaan kecil di pos ronda sudah punya [seratus dua puluh|delapan puluh] buku. Semua sumbangan warga. Yang punya buku anak tidak terpakai, kami jemput.", comments: ["Aku ada sekardus, bisa diambil Sabtu => Bisa, nanti kami datang", "Ide bagus sekali", "Yang meminjam banyak? => Anak-anak antre tiap sore"], tone: "proud", photos: ["books", "village"] },
    { text: "Kambing tetangga [masuk dapur|makan jemuran] lagi. Kami sudah rapat, kambingnya juga hadir, belum ada kesepakatan.", comments: ["Notulen rapatnya mana?", "Kambingnya punya hak suara", "Tawa pertama hari ini, makasih"], tone: "funny", photos: ["village"] },
  ],
};

export const homeProjects: Topic = {
  tone: "proud", photos: ["desk", "garden", "books"], feelings: ["proud", "tired", "happy"],
  comments: ["Rapi banget hasilnya", "Habis berapa kira-kira? => Kurang dari dua ratus ribu, kayunya bekas", "Belajar dari mana? => Tanya tukang dekat rumah, sisanya nekat", "Boleh pesan satu? => Belum berani, ini saja miring sedikit", "Tutorialnya dong"],
  stories: [
    { text: "Rak buku dari [palet bekas|papan sisa renovasi]. Diamplas dua hari, dicat setengah hari, ditatap dengan bangga entah berapa jam.", comments: ["Bagian ditatap itu wajib", "Kuat berapa buku? => Sudah diisi penuh, aman", "Catnya pakai yang apa? => Yang dasar air, tidak bau"], photos: ["books"] },
    { text: "Keran bocor dari minggu lalu akhirnya beres. Masalahnya cuma karet [seharga dua ribu|sebesar kuku]. Aku hampir ganti satu rumah.", comments: ["Karet kecil biang kerok", "Tukang andal baru nih", "Punyaku juga netes, besok kucoba => Matikan keran utama dulu, jangan sepertiku"], tone: "funny", photos: [] },
    { text: "Ganti warna dinding kamar jadi [hijau muda|krem|biru pucat]. Di kaleng kelihatan beda, di dinding kelihatan beda, di hati sudah telanjur sayang.", comments: ["Kalimat terakhir juara", "Warnanya menenangkan", "Satu kaleng cukup? => Butuh dua, temboknya haus"], photos: ["desk"] },
    { text: "Lampu teras sekarang menyala sendiri waktu gelap. Rakit sendiri, sempat [korslet kecil|terbalik kabelnya]. Kata {friend}, yang penting dicek orang yang paham dulu sebelum dipasang.", comments: ["Aman sudah dicek? => Sudah, tetangga teknisi listrik yang periksa", "Keren, sensornya beli di mana?", "Berguna banget kalau pulang malam"], tone: "proud", photos: ["village"] },
    { text: "Beres-beres gudang. Nemu [raket patah|radio lama] , album foto, dan [tiga kabel yang tidak tahu punya siapa|kunci yang tidak tahu untuk pintu mana]. Disimpan lagi semuanya, siapa tahu perlu.", comments: ["Siapa tahu perlu, kalimat paling berbahaya", "Kabelnya jangan dibuang, nanti baru butuh", "Album fotonya unggah dong"], tone: "funny", photos: ["books"] },
  ],
};

export const gadgets: Topic = {
  tone: "plain", photos: ["desk"], feelings: ["happy", "tired", "excited"],
  comments: ["Coba dimatikan lalu dinyalakan lagi", "Punyaku pernah begitu juga", "Bawa ke tempat servis yang dekat kampus, orangnya jujur", "Cadangkan data dulu sebelum diapa-apakan => Betul, sudah kucadangkan", "Kalau sudah ketemu solusinya kabari ya"],
  stories: [
    { text: "Ponsel [jatuh ke ember|kecemplung bak mandi]. Sudah direndam beras semalaman, sekarang berasnya basah dan ponselnya tetap mati. Ada yang tahu tempat servis di {city}?", comments: ["Jangan dinyalakan dulu, langsung bawa servis", "Berasnya jadi dimasak? => Tidak berani", "Ada di dekat pasar, cepat dan murah => Meluncur besok, makasih"], tone: "sad", photos: [] },
    { text: "Ngajarin [Bapak|Ibu|Nenek] panggilan video. Sekarang tiap malam ada telepon, isinya langit-langit rumah dan suara \"ini sudah kelihatan belum?\"", comments: ["Langit-langit rumah orang tuaku juga hafal", "Suatu hari kita kangen suara itu", "Kamera depannya selalu tertutup jempol => Persis, tiap kali"], tone: "warm" },
    { text: "Buat yang sering kehabisan ruang simpan: hapus video grup keluarga yang [sama|dikirim lima kali]. Barusan dapat ruang kosong dua belas giga.", comments: ["Langsung coba, dapat delapan giga", "Isinya ucapan selamat pagi semua", "Tips paling berguna bulan ini"], tone: "funny", photos: [] },
    { text: "Belajar bikin situs sederhana buat usaha [Tante|kakak|tetangga]. Tombolnya masih lari ke mana-mana kalau dibuka di ponsel, tapi alamat dan nomor pesanan sudah kelihatan. Bertahap.", comments: ["Keren, pakai apa bikinnya? => Belajar dari dasar dulu, HTML sama CSS", "Yang penting nomor pesanannya jalan", "Kalau butuh yang coba-coba, aku siap"], tone: "proud" },
    { text: "Keyboard laptop huruf [A|R|E] sudah tidak berfungsi. Kalau pesanku ada yang aneh, mohon dimaklumi. Ini saja ditempel dari dokumen lama.", comments: ["Semngt y => Tidak lucu, tapi aku ketawa", "Pakai papan ketik luar dulu, murah", "Perjuangan sekali menulis status ini"], tone: "funny" },
  ],
};
