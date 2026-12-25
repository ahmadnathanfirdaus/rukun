import type { Topic } from "./topic.ts";

export const family: Topic = {
  tone: "warm", photos: ["village", "meal", "kites", "cake"], feelings: ["loved", "grateful", "happy"],
  comments: ["Sehat selalu sekeluarga", "Salam buat Ibu ya => Nanti kusampaikan, beliau pasti senang", "Hangat sekali bacanya", "Sudah besar ya, cepat sekali", "Peluk dari jauh", "Jadi kangen rumah"],
  stories: [
    { text: "{Child} (umur [empat|lima]) bertanya, \"Bulan kalau siang tidur di mana?\" Kujawab, \"Di sisi lain bumi.\" Dia berpikir lama, lalu bilang, \"[Sama siapa?|Semoga kasurnya empuk.]\"", comments: ["Jawaban paling lembut", "Catat semua, nanti dibaca waktu dia besar => Sudah satu buku penuh", "Aku juga jadi kepikiran"], who: "parent", photos: ["kites"] },
    { text: "Ibu belajar pakai emoji. Tadi beliau mengabarkan tetangga sakit dengan [tiga gambar pesta|wajah tertawa sampai menangis]. Sudah kujelaskan, dibalas jempol.", comments: ["Ibuku juga, semua kabar pakai bunga mawar", "Dibalas jempol, tamat", "Semoga tetangganya cepat pulih => Sudah membaik, terima kasih"], tone: "funny", photos: [] },
    { text: "Bapak hari ini berumur [enam puluh lima|tujuh puluh]. Katanya tidak mau dirayakan, tapi dari pagi sudah pakai [baju batik terbaik|minyak rambut]. Selamat ulang tahun, Pak.", comments: ["Sehat selalu, Bapak", "Tidak mau dirayakan tapi siap, khas sekali", "Selamat ulang tahun buat Bapak => Terima kasih, beliau titip salam"], photos: ["cake", "meal"], feelings: ["loved", "grateful"] },
    { text: "Makan malam lengkap berenam setelah [setahun|sekian lama]. Meja kesempitan, kursi pinjam tetangga, semua bicara bersamaan. Tidak ada yang mendengarkan, semua bahagia.", comments: ["Ributnya rumah itu mahal", "Kursi pinjaman selalu ada di acara keluarga", "Simpan momennya baik-baik"], hours: [18, 23], photos: ["meal"] },
    { text: "Kangen Nenek hari ini. Entah kenapa, mungkin karena [ada yang menjemur kerupuk|bau bedak di angkot]. Resep {dish} beliau masih kusimpan, tulisannya miring-miring, takarannya \"secukupnya\".", comments: ["Peluk jauh", "\"Secukupnya\" itu ilmu yang hilang bersama mereka", "Masak dan bagikan, beliau pasti senang"], tone: "sad", feelings: ["sad", "loved"], photos: [] },
    { text: "Si bungsu akhirnya bisa [naik sepeda roda dua|mengikat tali sepatu sendiri]. Jatuh tiga kali, bangun empat kali, lalu minta es krim sebagai bayaran.", comments: ["Bayaran yang pantas", "Pintar sekali", "Es krim rasa apa? => Cokelat, dua sendok sudah tumpah"], tone: "proud", who: "parent" },
    { text: "Adik pindah ke {hometown} untuk kerja. Rumah jadi [sepi|terlalu rapi]. Kamarnya masih kubersihkan tiap {day}, jaga-jaga kalau dia tiba-tiba pulang.", comments: ["Kakak yang baik", "Adikmu pasti kangen juga", "Kirim paket makanan, itu bahasa kangen => Sudah dua kardus"], tone: "sad", photos: ["train"] },
    { text: "Kakek dan Nenek menikah [lima puluh dua|empat puluh delapan] tahun. Ditanya rahasianya, Kakek bilang \"sabar\". Nenek bilang \"Kakek pura-pura tidak dengar\".", comments: ["Rahasia yang sebenarnya keluar juga", "Semoga langgeng terus", "Ini baru pasangan panutan"], tone: "funny", photos: ["cake", "flowers"] },
  ],
};

export const cats: Topic = {
  tone: "funny", photos: ["cat"], feelings: ["happy", "loved"],
  comments: ["Mukanya minta dicubit", "Namanya siapa? => {Cat}, dipanggil tidak pernah menoleh", "Gendut sekali, sehat ya", "Dia pemilik rumahnya, kamu cuma menumpang", "Boleh kuadopsi? => Tidak boleh, dia sudah jadi kepala keluarga", "Titip elus di kepalanya", "Kucingku persis begini kelakuannya"],
  stories: [
    { text: "{Cat} dibelikan tempat tidur [empuk|mahal]. Dia tidur di kardusnya.", comments: ["Kardus tetap nomor satu", "Sudah kuduga dari kalimat pertama", "Tempat tidurnya buat kamu saja => Sudah kucoba, memang empuk"] },
    { text: "Kucing liar yang sering makan di teras, {time} datang membawa [tiga anaknya|dua anaknya]. Diperkenalkan satu-satu, lalu semua duduk menunggu. Kami resmi jadi warung.", comments: ["Kamu dipercaya, itu kehormatan", "Warung buka dua puluh empat jam", "Butuh bantuan makanan? => Masih cukup, terima kasih ya"], tone: "warm" },
    { text: "Jam tiga pagi. {Cat} berlari dari ujung ke ujung rumah tanpa alasan. Jam tujuh dia tidur nyenyak. Aku yang [ke kantor|kuliah] dengan mata panda.", comments: ["Jadwal lari malam", "Dia mengejar hantu, percayalah", "Coba ajak main dulu sebelum tidur => Aku yang kelelahan duluan"], hours: [7, 14] },
    { text: "Hilang: kucing [oranye|abu-abu|belang tiga], ekor pendek, nama {cat}, terakhir terlihat di {place}. Sangat suka ikan, sedikit galak. Kalau melihat, tolong hubungi aku.", comments: ["Aku bagikan di grup warga", "Tadi pagi lihat yang mirip dekat musala => Aku ke sana sekarang, terima kasih!", "Semoga cepat pulang"], tone: "sad", feelings: ["sad"] },
    { text: "{Cat} SUDAH PULANG. Kurus sedikit, kotor banyak, tidak merasa bersalah sama sekali. Terima kasih semua yang ikut mencari.", comments: ["Syukurlah!", "Dia habis liburan, jangan ditanya", "Ikut lega, dari kemarin kepikiran"], tone: "warm", feelings: ["happy", "grateful"] },
    { text: "Rapat daring, {cat} duduk tepat di depan kamera, membelakangi peserta. Atasan bilang, \"Baik, ada tanggapan lain?\"", comments: ["Tanggapannya sudah jelas", "Rapat paling jujur", "Angkat jadi kepala divisi"], who: "worker", hours: [9, 18], photos: ["cat", "desk"] },
    { text: "Dari yang tadinya \"tidak boleh ada kucing di rumah ini\", sekarang Bapak [menyuapi|menggendong] {cat} sambil nonton berita. Tidak ada yang berani mengungkit.", comments: ["Semua bapak begitu akhirnya", "Jangan diungkit, nanti malu", "Yang paling menolak yang paling sayang"], tone: "warm" },
  ],
};

export const celebration: Topic = {
  tone: "warm", photos: ["cake", "meal", "flowers"], feelings: ["happy", "loved", "grateful"],
  comments: ["Selamat ya!", "Ikut bahagia", "Semoga makin berkah", "Kuenya beli di mana? => Buatan tetangga, nanti kukirim kontaknya", "Maaf tidak bisa datang, doa dari jauh => Terima kasih, doanya sudah sampai", "Panjang umur, sehat selalu"],
  stories: [
    { text: "Terima kasih untuk semua ucapan dan doanya. Umur bertambah, [encok|uban] ikut bertambah, semoga [bijaknya|sabarnya] juga. Belum sempat balas satu-satu, tapi semua kubaca.", comments: ["Selamat ulang tahun, traktirannya kutagih", "Yang tua makin jadi", "Sehat selalu, kawan"], photos: ["cake"] },
    { text: "Kejutan kecil di kantor: kue, lilin yang tidak mau mati, dan [{friend} yang bocor duluan|lagu yang nadanya beda-beda]. Pura-pura kaget itu ternyata butuh bakat.", comments: ["Aku tidak bocor, cuma kelepasan => Kamu bilang \"nanti jam tiga jangan ke mana-mana\"", "Selamat ulang tahun!", "Aktingmu lumayan kok"], tone: "funny", who: "worker", photos: ["cake"] },
    { text: "{Friend} resmi menikah hari ini. Dari teman sebangku, teman bolos, sampai jadi saksi. Air mataku itu keringat, tolong dicatat.", comments: ["Dicatat: keringat mata", "Selamat menempuh hidup baru buat mereka", "Kamu kapan? => Sinyalnya putus-putus nih"], tone: "warm", photos: ["flowers", "meal"] },
    { text: "Syukuran rumah baru. Kecil, catnya belum rata, cicilannya masih panjang, tapi pintunya selalu terbuka. Mampir ya.", comments: ["Selamat rumah barunya!", "Aku bawa sapu sama lampu, tradisi", "Cat bisa menyusul, yang penting hangat => Betul, terima kasih"], tone: "proud", photos: ["village", "meal"] },
    { text: "Selamat hari lahir untuk [kelompok kami|warung kecil kami] yang ke-[tiga|lima]. Dari [dua meja|modal nekat] jadi [punya pelanggan tetap|sepuluh meja]. Hari ini es teh gratis sampai habis.", comments: ["Meluncur untuk es tehnya", "Semoga makin ramai", "Aku pelanggan pertama, ingat ya => Mana mungkin lupa"], tone: "proud", photos: ["cake", "meal"] },
  ],
};

export const smallBusiness: Topic = {
  tone: "proud", photos: ["market", "meal", "desk", "cake"], feelings: ["proud", "grateful", "excited"],
  comments: ["Laris manis ya", "Bisa kirim ke luar kota? => Bisa, kemasannya sudah aman", "Aku pesan dua, kirim ke alamat biasa => Siap, dikirim besok pagi", "Bantu bagikan ke grup kantor", "Kemasannya makin bagus", "Harga grosir ada? => Ada, mulai dua belas pcs"],
  stories: [
    { text: "Pesanan {cake} [seratus|dua ratus] kotak untuk acara {day}. Dapur dari jam tiga pagi, semua saudara jadi karyawan, bayarannya [kue yang gosong|makan siang]. Alhamdulillah selesai tepat waktu.", comments: ["Karyawan terbaik memang saudara", "Kue gosongnya masih ada? => Habis duluan malah", "Rezeki lancar terus ya"], photos: ["cake", "meal"] },
    { text: "Hari pertama buka lapak di {place}. Terjual [empat|tujuh], dua di antaranya dibeli tetangga sendiri. Tidak apa-apa, tadi pagi masih nol.", comments: ["Dari nol ke empat itu tak terhingga persen", "Besok aku mampir => Ditunggu, aku simpankan satu", "Langkah pertama yang paling berat sudah lewat"], photos: ["market"] },
    { text: "Untuk yang tanya harga lalu menghilang: tidak apa-apa, aku tetap [sayang|menunggu]. Stok {cake} masih ada ya.", comments: ["Aku salah satunya, maaf, ini mau pesan => Akhirnya kembali juga", "Kesabaran penjual daring", "Ngakak, pesan satu deh"], tone: "funny", photos: ["cake"] },
    { text: "Belajar catat uang masuk dan keluar. Ternyata selama ini untungnya habis untuk [ongkos kirim yang tidak dihitung|jajan sendiri]. Bulan ini lebih rapi, pelan-pelan jadi pedagang sungguhan.", comments: ["Pencatatan itu separuh usaha", "Pakai buku atau aplikasi? => Buku tulis dulu, yang penting konsisten", "Jajan sendiri itu biaya riset"], tone: "plain", photos: ["desk"] },
    { text: "Ada pelanggan yang selalu beli [tiga bungkus|satu bungkus] tiap {day}, sudah dua tahun. Tadi beliau bilang mau pindah ke {hometown}. Kami bawakan satu kantong penuh. Gratis, Bu, untuk di jalan.", comments: ["Pelanggan jadi keluarga", "Ibunya pasti terharu", "Ini yang tidak bisa ditiru toko besar"], tone: "warm", photos: ["market"] },
    { text: "Butuh saran nama untuk usaha [keripik singkong|sambal rumahan|jahit]. Kandidat sejauh ini: \"Kriuk Kampung\", \"Dapur Belakang\", dan usul Bapak, \"Usaha\". Pilih yang mana?", comments: ["Usul Bapak paling jujur", "Dapur Belakang, enak diucapkan => Banyak yang pilih ini", "Kriuk Kampung dong"], tone: "funny", photos: [] },
  ],
};
