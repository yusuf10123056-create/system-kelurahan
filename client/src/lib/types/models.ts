export type RoleCode =
  | "LURAH"
  | "SEKEL"
  | "KASI_PEM"
  | "KASI_EKBANG"
  | "KASI_KESOS";

export interface BaseEntity {
  id: string;
  dibuat_pada: string;
  diubah_pada: string;
}

export interface BaseMaster extends BaseEntity {
  nama: string;
  aktif: boolean;
  urutan?: number;
}

export interface RwItem extends BaseMaster {
  no: string; // mis. "01", "02"
  keterangan?: string;
}

export interface RtItem extends BaseMaster {
  rw_id: string;
  no: string; // mis. "01", "02"
}

export interface PekerjaanItem extends BaseMaster {
  mata_pencaharian_id: string;
}

export interface PendidikanItem extends BaseMaster {
  jenjang?: string;
}

export interface DisabilitasItem extends BaseMaster {
  kelompok: "FISIK" | "MENTAL";
}

export interface JenisLayananItem extends BaseMaster {
  kategori: "ADMINDUK" | "CAPIL" | "PERTANAHAN";
}

export interface JabatanPengurusItem extends BaseMaster {
  tingkat: "RW" | "RT" | "KEDUANYA";
}

export interface SeksiKepengurusanItem extends BaseMaster {
  tingkat: "RW" | "RT";
}

export interface KeluargaItem extends BaseEntity {
  no_kk: string; // 16 digit
  rt_id: string;
  alamat: string;
  tgl_kk: string;
  kepala_penduduk_id?: string;
}

export interface PendudukItem extends BaseEntity {
  nik: string; // 16 digit
  keluarga_id: string;
  no_urut: number;
  nama: string;
  hubungan_id: string;
  jenis_kelamin: "L" | "P";
  tempat_lahir: string;
  tgl_lahir: string;
  status_kawin_id: string;
  tgl_kawin?: string;
  agama_id: string;
  etnis_id?: string;
  pendidikan_id: string;
  status_sekolah: "TIDAK_BELUM" | "SEDANG" | "TAMAT";
  pekerjaan_id: string;
  gol_darah_id?: string;
  nama_ayah: string;
  nama_ibu: string;
  disabilitas_id?: string;
  kewarganegaraan?: "WNI" | "WNI_KET" | "WNA";
  tgl_mulai_tinggal?: string;
  tgl_pindah?: string;
  status_penduduk: "AKTIF" | "PINDAH" | "MENINGGAL";
  tgl_update: string;
}

export interface PendudukSementaraItem extends BaseEntity {
  nik?: string;
  nama: string;
  jenis_kelamin: "L" | "P";
  tempat_lahir: string;
  tgl_lahir: string;
  status_kawin_id: string;
  agama_id: string;
  pendidikan_id: string;
  pekerjaan_id: string;
  kedudukan: string;
  asal_daerah: string;
  kategori_asal?: "DALAM_KOTA" | "LUAR_KOTA_JABAR" | "LUAR_JABAR";
  rt_id: string;
  alamat_tujuan: string;
  mulai_tinggal: string;
  selesai_tinggal?: string;
  maksud_tujuan: string;
  dokumentasi_url?: string;
  kontak: string;
}

export interface MutasiPendudukItem extends BaseEntity {
  penduduk_id: string;
  jenis: "LAHIR" | "MATI" | "PINDAH" | "DATANG";
  tgl_perubahan: string;
  rt_id: string;
  alamat: string;
  keterangan?: string;
  dibuat_oleh: string;
}

export interface LayananItem extends BaseEntity {
  kategori: "ADMINDUK" | "CAPIL" | "PERTANAHAN";
  jenis_layanan_id: string;
  no_registrasi: string;
  nik_pemohon: string;
  nama_pemohon: string;
  nama_pelapor?: string;
  nik_terkait?: string;
  rt_id: string;
  luas_tanah_m2?: number;
  perihal?: string;
  status: "PROSES" | "SELESAI" | "DITOLAK";
  tgl_masuk: string;
  tgl_selesai?: string;
}

export interface BukuKejadianItem extends BaseEntity {
  hari?: string;
  tanggal: string;
  jam: string;
  lokasi: string;
  rt_id: string;
  jenis_kejadian_id: string;
  asal_kejadian?: string;
  korban_jiwa?: string;
  kerugian_kekayaan?: string;
  upaya_penanggulangan: string;
  dokumentasi_url?: string;
}

export interface ProyekItem extends BaseEntity {
  tahun: number;
  rt_id: string;
  jenis_proyek: string;
  ukuran: string;
  sifat_proyek: "BARU" | "REHAB" | "PERLUASAN";
  apbd_prov: number;
  apbd_kota: number;
  swadaya: number;
  keterangan?: string;
}

export interface SkKepengurusanItem extends BaseEntity {
  rw_id: string;
  rt_id?: string;
  penerbit: string;
  nomor: string;
  tanggal: string;
  masa_bakti_mulai: string;
  masa_bakti_akhir: string;
  file_url?: string;
}

export interface PengurusItem extends BaseEntity {
  rw_id: string;
  rt_id?: string;
  nama: string;
  jabatan_id: string;
  seksi_id?: string;
  jenis_kelamin: "L" | "P";
  kontak: string;
  alamat: string;
  sk_id?: string;
  aktif: boolean;
}

export interface LinmasItem extends BaseEntity {
  rw_id: string;
  rt_id?: string;
  penduduk_id?: string;
  nik?: string;
  nama: string;
  jenis_kelamin: "L" | "P";
  tempat_lahir: string;
  tgl_lahir: string;
  status_kawin_id: string;
  agama_id: string;
  pendidikan_id: string;
  pekerjaan_id: string;
  alamat: string;
  jabatan: string;
  masa_bakti_akhir: string;
  foto_url?: string;
  kontak?: string;
  aktif: boolean;
}

export interface PotensiPeriodeItem extends BaseEntity {
  tahun: number;
  semester: 1 | 2;
  status: "TERBUKA" | "DIKUNCI";
  dikunci_oleh?: string;
  dikunci_pada?: string;
}

export interface IndikatorItem extends BaseEntity {
  kode: string;
  bab: string;
  subbab: string;
  label: string;
  satuan: string;
  tipe_input: string;
  opsi_enum?: string[];
  komponen: string[];
  owner_seksi: RoleCode;
  sumber: "INPUT" | "TURUNAN";
  urutan: number;
  aktif: boolean;
}

export interface PotensiNilaiItem extends BaseEntity {
  periode_id: string;
  rw_id: string;
  rt_id: string;
  indikator_id: string;
  komponen: string;
  nilai_num?: number;
  nilai_text?: string;
  diubah_oleh: string;
}

export interface RencanaItem extends BaseEntity {
  jenis: "PROGRAM_KERJA" | "RENCANA_GIAT";
  parent_id?: string;
  tahun: number;
  bidang: string;
  nama: string;
  penanggung_jawab: string;
  anggaran: number;
  lokasi_rw_id?: string;
  lokasi_rt_id?: string;
  lokasi_teks: string;
  tgl_mulai?: string;
  tgl_selesai?: string;
  status: "DRAF" | "DIAJUKAN" | "DIVERIFIKASI" | "REVISI" | "DISETUJUI" | "DITOLAK";
  dibuat_oleh: string;
}

export interface RencanaRiwayatItem extends BaseEntity {
  rencana_id: string;
  dari_status: string;
  ke_status: string;
  oleh: string;
  catatan?: string;
  waktu: string;
}

export interface SuratMasukItem extends BaseEntity {
  no_agenda: string;
  nomor_surat: string;
  tgl_surat: string;
  tgl_diterima: string;
  asal_instansi: string;
  perihal: string;
  sifat: "BIASA" | "PENTING" | "SEGERA" | "RAHASIA";
  file_url?: string;
  status_disposisi: "DITERIMA" | "MENUNGGU_DISPOSISI" | "DIDISPOSISIKAN" | "SELESAI";
}

export interface DisposisiItem extends BaseEntity {
  surat_id: string;
  dari_user: string;
  kepada_seksi: RoleCode;
  instruksi: string;
  batas_waktu?: string;
  status: "MENUNGGU" | "SELESAI";
  catatan_tindak_lanjut?: string;
}

export interface SuratKeluarItem extends BaseEntity {
  no_agenda: string;
  nomor_surat: string;
  tanggal: string;
  tujuan_instansi: string;
  perihal: string;
  sifat: "BIASA" | "PENTING" | "SEGERA" | "RAHASIA";
  pembuat_seksi: RoleCode;
  file_url?: string;
  status: "DRAF" | "MENUNGGU_PERSETUJUAN" | "DISETUJUI" | "TERKIRIM" | "DITOLAK";
}

export interface LaporanItem extends BaseEntity {
  seksi_id: RoleCode;
  jenis: string;
  periode: string;
  ringkasan: string;
  file_url?: string;
  status: "DRAF" | "DIKIRIM" | "DITERIMA" | "DIKEMBALIKAN";
  catatan_lurah?: string;
}

export interface NotifikasiItem extends BaseEntity {
  role_tujuan: RoleCode;
  judul: string;
  pesan: string;
  dibaca: boolean;
  tautan?: string;
}

export interface AuditLogItem {
  id: string;
  waktu: string;
  pengguna: string;
  role: RoleCode;
  aksi: "TAMBAH" | "UBAH" | "HAPUS" | "NONAKTIF" | "EKSPOR" | "LOGIN" | "RESET";
  entitas: string;
  entitas_id?: string;
  keterangan: string;
}
