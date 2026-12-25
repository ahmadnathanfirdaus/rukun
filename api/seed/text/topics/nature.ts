import type { Topic } from "./topic.ts";

export const gardening: Topic = {
  tone: "proud", photos: ["garden", "flowers"], feelings: ["happy", "proud"],
  comments: ["Subur sekali", "Pupuknya apa? => Kompos dapur saja, kulit bawang dan ampas kopi", "Minta anakannya dong => Ambil saja ke rumah, sudah berebut tempat", "Punyaku selalu mati, sedih", "Disiram berapa kali sehari? => Sekali pagi, kalau panas sekali tambah sore", "Tangan dingin memang beda"],
  stories: [
    { text: "Panen perdana {plant} dari pot di [teras|atap|samping rumah]. Jumlahnya [tujuh|sebelas] buah. Dibagi rata satu keluarga, masing-masing dapat satu dan setengah kebanggaan.", comments: ["Panen perdana tidak akan terlupa", "Setengah kebanggaan, haha", "Mulai dari bibit atau beli jadi? => Dari biji sisa masak"], photos: ["garden"] },
    { text: "Daun {plant} menguning semua. Kebanyakan air, kurang matahari, atau [aku yang kurang ngajak ngobrol|tanahnya yang lelah]? Mohon petunjuk yang lebih senior.", comments: ["Cek lubang bawah potnya, mungkin mampet => Betul! Airnya menggenang, terima kasih", "Pindah ke tempat yang kena matahari pagi", "Potong yang kuning biar tenaganya ke daun baru"], tone: "plain" },
    { text: "Ternyata yang makan daun {plant} tiap malam adalah [ulat sebesar jari|siput sekeluarga]. Kami sudah bicara baik-baik. Mereka kupindahkan ke [kebun kosong|semak belakang].", comments: ["Bicara baik-baik, haha", "Besok balik lagi bawa teman", "Penyelesaian paling damai"], tone: "funny" },
    { text: "Barter pagi ini: satu setek {plant} ditukar dengan [seikat kemangi|bibit pepaya]. Tidak ada uang yang berpindah, tapi dua-duanya merasa untung.", comments: ["Sistem ekonomi terbaik", "Aku punya sirih gading, mau tukar? => Mau, kapan bisa ke rumah?", "Tetangga idaman"], tone: "warm", hours: [6, 14] },
    { text: "Pohon mangga yang ditanam [Kakek|Bapak] waktu aku lahir, tahun ini berbuah lebat sekali. Sudah dibagi ke satu gang masih ada dua ember. Yang lewat silakan ambil di pagar.", comments: ["Ikut ambil dua ya", "Pohon yang tumbuh bareng itu istimewa", "Dibuat manisan juga enak => Ide bagus, malam ini coba"], tone: "warm", photos: ["garden", "village"] },
    { text: "Kebun sekolah hasil karya anak-anak: kangkung, bayam, dan satu pot berisi [batu yang katanya sedang tumbuh|permen yang ditanam diam-diam]. Kami siram semuanya.", comments: ["Disiram semuanya, betul sekali", "Kabari kalau batunya sudah berbunga", "Imajinasi jangan sampai layu"], tone: "funny", photos: ["garden"] },
  ],
};

export const farming: Topic = {
  tone: "warm", photos: ["riceTerraces", "market", "kites"], feelings: ["grateful", "tired", "proud"],
  comments: ["Semoga harganya bagus", "Sehat selalu para petani", "Panen berapa ton? => Belum ditimbang, tapi lebih baik dari musim lalu", "Rindu bau sawah", "Kalau panen kabari, mau beli langsung => Siap, langsung dari sawah lebih murah"],
  stories: [
    { text: "Musim tanam dimulai. Dari pagi sudah di sawah bareng [Bapak|Paman|warga]. Punggung pegal, kaki penuh lumpur, makan siang di saung rasanya [seperti pesta|tidak ada duanya].", comments: ["Makan di saung itu mewah yang sebenarnya", "Lauknya apa? => {Dish} dan sambal", "Semangat, semoga hasilnya melimpah"], hours: [11, 20] },
    { text: "Pulang ke {hometown} pas padi mulai menguning. Suara burung, suara air, dan suara [Bapak mengusir burung|motor tetangga]. Seminggu di sini rasanya cukup untuk setahun.", comments: ["Titip hirup udaranya", "Salam buat orang rumah", "Kapan balik ke kota? => {Day}, kalau tidak berubah pikiran"], tone: "beautiful" },
    { text: "Jagung sudah bisa dipanen, dijual langsung dari kebun di {hometown}. Manis, baru petik tadi. Beli sekarung boleh, beli dua buah juga dilayani.", comments: ["Bisa kirim ke {city}? => Bisa, berangkat tiap Rabu", "Dua buah juga dilayani, ini baru pelayanan", "Pesan sekarung ya"], tone: "plain", photos: ["riceTerraces", "market"] },
    { text: "Kata Kakek, petani itu [belajar sabar dari tanah|bertaruh dengan langit tiap musim]. Tahun ini langitnya baik. Terima kasih, hujan yang datang tepat waktu.", comments: ["Kakek selalu benar", "Kalimat yang menenangkan", "Ikut bersyukur"], feelings: ["grateful"] },
    { text: "Bebek [dua puluh|tiga puluh] ekor lewat di jalan desa dengan sangat tertib. Motor, mobil, dan satu truk menunggu. Tidak ada yang membunyikan klakson.", comments: ["Bebek lebih tertib dari kita", "Pemimpin barisannya layak dapat medali", "Pemandangan yang bikin adem"], tone: "funny", photos: ["riceTerraces", "road"] },
  ],
};

export const sea: Topic = {
  tone: "beautiful", photos: ["beach", "lake"], feelings: ["happy", "grateful"],
  comments: ["Lautnya tenang sekali", "Dapat ikan apa? => Kakap dua, sisanya cerita", "Kangen pantai", "Ke sana lewat mana? => Lewat jalur selatan, tiga jam dari {city}", "Hati-hati ombak ya", "Bawa oleh-oleh jangan lupa"],
  stories: [
    { text: "Mancing dari [subuh|jam lima] sampai siang. Hasil: [dua ikan kecil|satu ikan dan satu sandal]. Pulang tetap bahagia, orang rumah tetap [beli ikan di pasar|tertawa].", comments: ["Sandalnya sepasang tidak?", "Ikan kecilnya dilepas lagi? => Dilepas, biar besar dulu", "Yang dicari memang ketenangannya"], tone: "funny", hours: [11, 20] },
    { text: "Kaki di pasir, sandal entah di mana, ponsel hampir mati. Kalau tidak ada kabar sampai {day}, berarti aku [baik-baik saja|sedang bahagia].", comments: ["Matikan sekalian ponselnya", "Iri dengan damai", "Sandalnya ketemu? => Ketemu satu"], photos: ["beach"] },
    { text: "Bersih-bersih pantai {day} ini terkumpul [empat puluh|enam puluh dua] karung. Paling banyak bungkus plastik, paling aneh [papan skor|kursi plastik utuh]. Terima kasih semua yang datang dan bawa bekal sendiri.", comments: ["Bulan depan ikut, janji", "Kursi plastiknya masih bisa dipakai tuh", "Hebat, terima kasih sudah merawat"], tone: "proud", photos: ["beach"] },
    { text: "Perahu {friend} selesai dicat ulang. Warnanya [merah dan putih|biru langit], namanya diambil dari nama putrinya. Besok melaut pertama kali setelah [dua bulan|sebulan] di darat.", comments: ["Semoga selalu pulang dengan selamat", "Nama yang bagus untuk perahu", "Semoga tangkapannya banyak"], tone: "warm", photos: ["beach", "lake"] },
    { text: "Dayung pelan di danau, kabut belum pergi. Suara yang terdengar cuma air dan burung yang entah di mana. {City}, kamu cantik kalau pagi.", comments: ["Fotonya seperti lukisan", "Sewa perahunya mahal? => Dua puluh lima ribu sepuasnya", "Kabutnya sampai jam berapa? => Jam tujuh sudah hilang"], hours: [6, 10], photos: ["lake"] },
  ],
};

export const travel: Topic = {
  tone: "beautiful", photos: ["beach", "road", "mountain", "train", "waterfall", "city"], feelings: ["excited", "happy", "grateful"],
  comments: ["Habis berapa total? => Di bawah sejuta, menginap di rumah teman", "Minta rute lengkapnya dong => Nanti kutulis ya, panjang ceritanya", "Selamat jalan-jalan, hati-hati", "Foto-fotonya ditunggu", "Makanan yang wajib dicoba apa? => {Snack}, dekat alun-alun", "Aku yang di rumah ikut senang"],
  stories: [
    { text: "Mudik naik motor [{hometown}|ke rumah nenek], [sembilan|sebelas] jam, tiga kali berhenti, sekali nyasar. Yang nyasar justru dapat pemandangan paling bagus.", comments: ["Nyasar yang beruntung", "Pinggangnya apa kabar?", "Selamat sampai tujuan, istirahat dulu => Sudah dipijat, sudah makan, sudah tidur"], photos: ["road", "riceTerraces"], tone: "warm" },
    { text: "Tiga hari di {hometown}. Tidak ke tempat terkenal sama sekali, cuma [jalan kaki di pasar pagi|duduk di pelabuhan] dan ngobrol dengan orang yang mau diajak ngobrol. Liburan terbaik tahun ini.", comments: ["Cara jalan-jalan favoritku juga", "Obrolan paling berkesan apa? => Bapak nelayan yang hafal nama semua bintang", "Catat, tahun depan begini"], photos: ["market", "beach", "village"] },
    { text: "Rencana: bangun jam empat kejar matahari terbit. Kenyataan: bangun jam [delapan|sembilan], sarapan, tidur lagi. Namanya juga libur.", comments: ["Mataharinya terbit lagi besok", "Liburan yang sesungguhnya", "Sarapannya apa? => {Snack}, dua porsi"], tone: "funny", photos: ["beach"] },
    { text: "Ada yang pernah ke {hometown} bawa anak kecil? Butuh saran penginapan yang [dekat pantai|tidak terlalu ramai] dan makanan yang tidak pedas.", comments: ["Bulan lalu ke sana, penginapan warga dekat dermaga enak => Boleh minta nomornya?", "Bawa topi dan jaket, anginnya kencang", "Banyak bubur dan sup kok, aman"], tone: "plain", who: "parent", photos: [] },
    { text: "Koper hilang di bandara, isinya [oleh-oleh|baju tiga hari]. Setelah dua jam ternyata [terbawa rombongan sebelah yang kopernya kembar|masih ada di ban berjalan nomor lain]. Ikat pita warna mencolok, Teman-teman. Percayalah.", comments: ["Langsung beli pita oranye", "Untung ketemu", "Jantungnya pasti lepas dua jam itu"], tone: "funny", photos: [] },
    { text: "Kereta malam ke {hometown}. Bangku sebelah kosong, bekal masih hangat, jendela menampilkan [lampu-lampu desa|bulan yang ikut berjalan]. Kadang perjalanan lebih enak dari tujuan.", comments: ["Bulan yang ikut berjalan, waktu kecil aku percaya itu", "Selamat jalan, kabari kalau sampai", "Bekalnya apa? => Nasi, {dish}, dan kerupuk yang sudah remuk"], hours: [19, 23], photos: ["train"] },
  ],
};
