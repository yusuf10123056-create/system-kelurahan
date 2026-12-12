export interface StandardPendidikanSeed {
  nama: string;
  jenjang: "PRA" | "DASAR" | "MENENGAH" | "TINGGI";
  urutan: number;
}

export interface StandardDisabilitasSeed {
  nama: string;
  kelompok: "FISIK" | "MENTAL";
}

export interface StandardJenisLayananSeed {
  nama: string;
  kategori: "ADMINDUK" | "CAPIL" | "PERTANAHAN";
}

export interface StandardJabatanSeed {
  nama: string;
  tingkat: "RW" | "RT" | "KEDUANYA";
}

export interface StandardSeksiSeed {
  nama: string;
  tingkat: "RW" | "RT";
}

export interface StandardHubunganSeed {
  nama: string;
  is_kepala: boolean;
  urutan: number;
}

export const STANDARD_AGAMA: string[] = [
  "Islam",
  "Kristen",
  "Katolik",
  "Hindu",
  "Buddha",
  "Konghucu",
];

export const STANDARD_STATUS_KAWIN: string[] = [
  "Belum Kawin",
  "Kawin Tercatat",
  "Kawin Tidak Tercatat",
  "Cerai Hidup",
  "Cerai Mati",
];

export const STANDARD_HUBUNGAN_KELUARGA: StandardHubunganSeed[] = [
  { nama: "Kepala Keluarga", is_kepala: true, urutan: 1 },
  { nama: "Suami", is_kepala: false, urutan: 2 },
  { nama: "Istri", is_kepala: false, urutan: 3 },
  { nama: "Anak", is_kepala: false, urutan: 4 },
  { nama: "Menantu", is_kepala: false, urutan: 5 },
  { nama: "Cucu", is_kepala: false, urutan: 6 },
  { nama: "Orang Tua", is_kepala: false, urutan: 7 },
  { nama: "Mertua", is_kepala: false, urutan: 8 },
  { nama: "Famili Lain", is_kepala: false, urutan: 9 },
  { nama: "Pembantu", is_kepala: false, urutan: 10 },
  { nama: "Lainnya", is_kepala: false, urutan: 11 },
];

export const STANDARD_GOL_DARAH: string[] = [
  "A",
  "B",
  "AB",
  "O",
  "Tidak Tahu",
];

export const STANDARD_PENDIDIKAN: StandardPendidikanSeed[] = [
  { nama: "Tidak/Belum Sekolah", jenjang: "PRA", urutan: 1 },
  { nama: "Tidak Tamat SD/sederajat", jenjang: "DASAR", urutan: 2 },
  { nama: "TK/Sederajat", jenjang: "PRA", urutan: 3 },
  { nama: "SD/sederajat", jenjang: "DASAR", urutan: 4 },
  { nama: "SLTP/sederajat", jenjang: "DASAR", urutan: 5 },
  { nama: "SLTA/sederajat", jenjang: "MENENGAH", urutan: 6 },
  { nama: "D-1/sederajat", jenjang: "TINGGI", urutan: 7 },
  { nama: "D-2/sederajat", jenjang: "TINGGI", urutan: 8 },
  { nama: "D-3/sederajat", jenjang: "TINGGI", urutan: 9 },
  { nama: "D-4/sederajat", jenjang: "TINGGI", urutan: 10 },
  { nama: "S-1/sederajat", jenjang: "TINGGI", urutan: 11 },
  { nama: "S-2/sederajat", jenjang: "TINGGI", urutan: 12 },
  { nama: "S-3/sederajat", jenjang: "TINGGI", urutan: 13 },
];

export const STANDARD_MATA_PENCAHARIAN: string[] = [
  "Pegawai Negeri Sipil",
  "TNI",
  "POLRI",
  "Buruh Harian Lepas",
  "Guru Swasta",
  "Karyawan BUMN",
  "Karyawan BUMD",
  "Karyawan Swasta",
  "Dosen",
  "Dokter",
  "Perawat",
  "Apoteker",
  "Bidan",
  "Wartawan",
  "Purnawirawan/Pensiunan",
  "Wiraswasta",
  "Ibu Rumah Tangga",
  "Pengrajin",
  "Pedagang",
  "Penjahit",
  "Montir",
  "Sopir",
  "Pengemudi Becak",
  "Pelajar/Mahasiswa",
  "Belum/Tidak Bekerja",
  "Lainnya",
];

export const STANDARD_DISABILITAS: StandardDisabilitasSeed[] = [
  { nama: "Tuna Rungu", kelompok: "FISIK" },
  { nama: "Tuna Wicara", kelompok: "FISIK" },
  { nama: "Tuna Netra", kelompok: "FISIK" },
  { nama: "Tuna Daksa", kelompok: "FISIK" },
  { nama: "Lumpuh", kelompok: "FISIK" },
  { nama: "Sumbing", kelompok: "FISIK" },
  { nama: "Disabilitas Intelektual", kelompok: "MENTAL" },
  { nama: "Gangguan Jiwa", kelompok: "MENTAL" },
  { nama: "Gangguan Mental / Stres", kelompok: "MENTAL" },
];

export const STANDARD_JENIS_LAYANAN: StandardJenisLayananSeed[] = [
  { nama: "KTP-el", kategori: "ADMINDUK" },
  { nama: "Kartu Keluarga", kategori: "ADMINDUK" },
  { nama: "Surat Pindah", kategori: "ADMINDUK" },
  { nama: "Surat Datang", kategori: "ADMINDUK" },
  { nama: "Surat Keterangan Domisili", kategori: "ADMINDUK" },
  { nama: "Akta Kelahiran", kategori: "CAPIL" },
  { nama: "Akta Kematian", kategori: "CAPIL" },
  { nama: "Akta Perkawinan", kategori: "CAPIL" },
  { nama: "Akta Perceraian", kategori: "CAPIL" },
  { nama: "Surat Keterangan Tanah", kategori: "PERTANAHAN" },
  { nama: "Surat Keterangan Waris", kategori: "PERTANAHAN" },
  { nama: "Pengantar PBB", kategori: "PERTANAHAN" },
];

export const STANDARD_JENIS_KEJADIAN: string[] = [
  "Kebakaran",
  "Banjir",
  "Longsor",
  "Pohon Tumbang",
  "Kecelakaan Lalu Lintas",
  "Pencurian",
  "Perkelahian/Tawuran",
  "Kematian Mendadak",
  "Orang Hilang",
  "Lainnya",
];

export const STANDARD_ETNIS: string[] = [
  "Sunda",
  "Jawa",
  "Betawi",
  "Minangkabau",
  "Batak",
  "Tionghoa",
  "Lainnya",
];

export const STANDARD_JABATAN_PENGURUS: StandardJabatanSeed[] = [
  { nama: "Ketua", tingkat: "KEDUANYA" },
  { nama: "Sekretaris", tingkat: "KEDUANYA" },
  { nama: "Bendahara", tingkat: "KEDUANYA" },
  { nama: "Ketua Seksi", tingkat: "KEDUANYA" },
  { nama: "Anggota Seksi", tingkat: "KEDUANYA" },
];

export const STANDARD_SEKSI_KEPENGURUSAN: StandardSeksiSeed[] = [
  { nama: "Agama", tingkat: "RW" },
  { nama: "Perekonomian dan Pembangunan", tingkat: "RW" },
  { nama: "Kebersihan dan Lingkungan Hidup", tingkat: "RW" },
  { nama: "Ketentraman dan Ketertiban Umum", tingkat: "RW" },
  { nama: "Kesejahteraan Sosial", tingkat: "RW" },
  { nama: "Informasi dan Pelaporan", tingkat: "RW" },
  { nama: "Pembangunan dan Lingkungan Hidup", tingkat: "RT" },
  { nama: "Kesejahteraan Sosial", tingkat: "RT" },
  { nama: "Pemuda, Olah Raga dan Kesenian", tingkat: "RT" },
  { nama: "Wanita, Kesehatan dan KB", tingkat: "RT" },
];

export const STANDARD_JENIS_USAHA_EKONOMI: string[] = [
  "Jumlah Koperasi",
  "Industri Makanan",
  "Industri Meubeul",
  "Usaha Perdagangan",
  "Warung Makan",
  "Kios/Kelontong",
  "Bengkel",
  "Swalayan/Minimarket",
  "Percetakan",
  "Sablon",
  "Konveksi",
  "Cafe",
  "Salon",
  "Barbershop",
  "Pasar Tradisional",
  "Pasar Kaget",
];
