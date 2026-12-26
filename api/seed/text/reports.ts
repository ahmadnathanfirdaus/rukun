import type { ReportReason } from "rukun-contract";

export const REPORT_NOTES: Record<ReportReason, readonly string[]> = {
  spam: ["Sudah tiga kali muncul minggu ini.", "Isinya jualan terus, tidak ada hubungannya dengan grup.", "Kiriman yang sama ada di grup lain juga."],
  unkind: ["Menyindir anggota lain, bikin suasana tidak enak.", "Bahasanya kasar untuk grup ini."],
  false_info: ["Saya cek ke pak RT, infonya tidak benar.", "Jadwalnya salah, sudah diganti sejak bulan lalu.", "Sumbernya tidak jelas."],
  off_topic: ["Lebih cocok di grup jual beli.", "Tidak ada hubungannya dengan topik grup.", "Mungkin salah kirim grup?"],
  other: ["Ada nomor telepon orang lain di fotonya.", "Orang di foto ini tidak tahu kalau diunggah."],
};
