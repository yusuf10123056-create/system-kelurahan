import { t, type Static } from "elysia";

export const IdParams = t.Object({
  id: t.String({ format: "uuid", error: "ID tidak valid." }),
});

export const PendudukListQuery = t.Object({
  q: t.Optional(t.String()),
  rw_id: t.Optional(t.String()),
  rt_id: t.Optional(t.String()),
  status_penduduk: t.Optional(t.String()),
  all: t.Optional(t.String()),
  page: t.Optional(t.Numeric({ minimum: 1 })),
  size: t.Optional(t.Numeric({ minimum: 1, maximum: 200 })),
});

export const CreatePendudukBody = t.Object({
  mode: t.Union([t.Literal("KK_BARU"), t.Literal("KK_EXISTING")]),
  // Mode KK_EXISTING
  keluarga_id: t.Optional(t.String()),
  // Mode KK_BARU
  no_kk: t.Optional(t.String()),
  rt_id: t.Optional(t.String()),
  alamat: t.Optional(t.String()),
  tgl_kk: t.Optional(t.String()),
  // Identitas Penduduk
  nik: t.String({
    pattern: "^\\d{16}$",
    error: "NIK harus tepat 16 digit angka.",
  }),
  nama: t.String({
    minLength: 1,
    maxLength: 150,
    error: "Nama lengkap wajib diisi.",
  }),
  hubungan_id: t.Optional(t.String()),
  jenis_kelamin: t.Union([t.Literal("L"), t.Literal("P")]),
  tempat_lahir: t.String({
    minLength: 1,
    maxLength: 100,
    error: "Tempat lahir wajib diisi.",
  }),
  tgl_lahir: t.String({
    pattern: "^\\d{4}-\\d{2}-\\d{2}$",
    error: "Format tanggal lahir harus YYYY-MM-DD.",
  }),
  status_kawin_id: t.String({
    format: "uuid",
    error: "Status perkawinan wajib dipilih.",
  }),
  tgl_kawin: t.Optional(t.Union([t.String(), t.Null()])),
  agama_id: t.String({ format: "uuid", error: "Agama wajib dipilih." }),
  pendidikan_id: t.String({
    format: "uuid",
    error: "Pendidikan wajib dipilih.",
  }),
  status_sekolah: t.Union([
    t.Literal("TIDAK_BELUM"),
    t.Literal("SEDANG"),
    t.Literal("TAMAT"),
  ]),
  pekerjaan_id: t.String({
    format: "uuid",
    error: "Pekerjaan wajib dipilih.",
  }),
  nama_ayah: t.String({
    minLength: 1,
    maxLength: 150,
    error: "Nama ayah wajib diisi.",
  }),
  nama_ibu: t.String({
    minLength: 1,
    maxLength: 150,
    error: "Nama ibu wajib diisi.",
  }),
  gol_darah_id: t.Optional(t.Union([t.String(), t.Null()])),
  etnis_id: t.Optional(t.Union([t.String(), t.Null()])),
  disabilitas_id: t.Optional(t.Union([t.String(), t.Null()])),
  kewarganegaraan: t.Optional(
    t.Union([t.Literal("WNI"), t.Literal("WNI_KET"), t.Literal("WNA")])
  ),
  tgl_mulai_tinggal: t.Optional(t.Union([t.String(), t.Null()])),
  tgl_pindah: t.Optional(t.Union([t.String(), t.Null()])),
});

export const UpdatePendudukBody = t.Object({
  // Data KK opsional saat edit
  no_kk: t.Optional(t.String()),
  rt_id: t.Optional(t.String()),
  alamat: t.Optional(t.String()),
  tgl_kk: t.Optional(t.String()),
  // Identitas Penduduk
  nik: t.String({
    pattern: "^\\d{16}$",
    error: "NIK harus tepat 16 digit angka.",
  }),
  nama: t.String({
    minLength: 1,
    maxLength: 150,
    error: "Nama lengkap wajib diisi.",
  }),
  hubungan_id: t.String({
    format: "uuid",
    error: "Hubungan keluarga wajib dipilih.",
  }),
  jenis_kelamin: t.Union([t.Literal("L"), t.Literal("P")]),
  tempat_lahir: t.String({
    minLength: 1,
    maxLength: 100,
    error: "Tempat lahir wajib diisi.",
  }),
  tgl_lahir: t.String({
    pattern: "^\\d{4}-\\d{2}-\\d{2}$",
    error: "Format tanggal lahir harus YYYY-MM-DD.",
  }),
  status_kawin_id: t.String({
    format: "uuid",
    error: "Status perkawinan wajib dipilih.",
  }),
  tgl_kawin: t.Optional(t.Union([t.String(), t.Null()])),
  agama_id: t.String({ format: "uuid", error: "Agama wajib dipilih." }),
  pendidikan_id: t.String({
    format: "uuid",
    error: "Pendidikan wajib dipilih.",
  }),
  status_sekolah: t.Union([
    t.Literal("TIDAK_BELUM"),
    t.Literal("SEDANG"),
    t.Literal("TAMAT"),
  ]),
  pekerjaan_id: t.String({
    format: "uuid",
    error: "Pekerjaan wajib dipilih.",
  }),
  nama_ayah: t.String({
    minLength: 1,
    maxLength: 150,
    error: "Nama ayah wajib diisi.",
  }),
  nama_ibu: t.String({
    minLength: 1,
    maxLength: 150,
    error: "Nama ibu wajib diisi.",
  }),
  gol_darah_id: t.Optional(t.Union([t.String(), t.Null()])),
  etnis_id: t.Optional(t.Union([t.String(), t.Null()])),
  disabilitas_id: t.Optional(t.Union([t.String(), t.Null()])),
  kewarganegaraan: t.Optional(
    t.Union([t.Literal("WNI"), t.Literal("WNI_KET"), t.Literal("WNA")])
  ),
  tgl_mulai_tinggal: t.Optional(t.Union([t.String(), t.Null()])),
  tgl_pindah: t.Optional(t.Union([t.String(), t.Null()])),
});

export const PendudukSementaraQuery = t.Object({
  q: t.Optional(t.String()),
  rw_id: t.Optional(t.String()),
  rt_id: t.Optional(t.String()),
  all: t.Optional(t.String()),
});

export const UpsertPendudukSementaraBody = t.Object({
  nik: t.Optional(t.Union([t.String(), t.Null()])),
  nama: t.String({ minLength: 1, maxLength: 150, error: "Nama wajib diisi." }),
  jenis_kelamin: t.Union([t.Literal("L"), t.Literal("P")]),
  tempat_lahir: t.String({ minLength: 1, maxLength: 100 }),
  tgl_lahir: t.String({ pattern: "^\\d{4}-\\d{2}-\\d{2}$" }),
  status_kawin_id: t.String({ format: "uuid" }),
  agama_id: t.String({ format: "uuid" }),
  pendidikan_id: t.String({ format: "uuid" }),
  pekerjaan_id: t.String({ format: "uuid" }),
  kedudukan: t.String({ minLength: 1, maxLength: 100 }),
  asal_daerah: t.String({ minLength: 1, maxLength: 200 }),
  kategori_asal: t.Union([
    t.Literal("DALAM_KOTA"),
    t.Literal("LUAR_KOTA_JABAR"),
    t.Literal("LUAR_JABAR"),
  ]),
  rt_id: t.String({ format: "uuid" }),
  alamat_tujuan: t.String({ minLength: 1 }),
  mulai_tinggal: t.String({ pattern: "^\\d{4}-\\d{2}-\\d{2}$" }),
  selesai_tinggal: t.Optional(t.Union([t.String(), t.Null()])),
  maksud_tujuan: t.String({ minLength: 1 }),
  dokumentasi_url: t.Optional(t.Union([t.String(), t.Null()])),
  kontak: t.String({ maxLength: 50 }),
});

export const MutasiQuery = t.Object({
  q: t.Optional(t.String()),
  rw_id: t.Optional(t.String()),
  rt_id: t.Optional(t.String()),
  jenis: t.Optional(t.String()),
  all: t.Optional(t.String()),
});

export const CreateMutasiBody = t.Object({
  jenis: t.Union([
    t.Literal("LAHIR"),
    t.Literal("MATI"),
    t.Literal("PINDAH"),
    t.Literal("DATANG"),
  ]),
  tgl_perubahan: t.String({
    pattern: "^\\d{4}-\\d{2}-\\d{2}$",
    error: "Format tanggal perubahan harus YYYY-MM-DD.",
  }),
  keterangan: t.Optional(t.Union([t.String(), t.Null()])),
  // MATI / PINDAH
  penduduk_id: t.Optional(t.String()),
  // LAHIR / DATANG
  keluarga_id: t.Optional(t.String()),
  nik: t.Optional(t.String()),
  nama: t.Optional(t.String()),
  hubungan_id: t.Optional(t.String()),
  jenis_kelamin: t.Optional(t.Union([t.Literal("L"), t.Literal("P")])),
  tempat_lahir: t.Optional(t.String()),
  tgl_lahir: t.Optional(t.String()),
  status_kawin_id: t.Optional(t.String()),
  agama_id: t.Optional(t.String()),
  pendidikan_id: t.Optional(t.String()),
  pekerjaan_id: t.Optional(t.String()),
  nama_ayah: t.Optional(t.String()),
  nama_ibu: t.Optional(t.String()),
});

export type PendudukListQuery = Static<typeof PendudukListQuery>;
export type CreatePendudukBody = Static<typeof CreatePendudukBody>;
export type UpdatePendudukBody = Static<typeof UpdatePendudukBody>;
export type PendudukSementaraQuery = Static<typeof PendudukSementaraQuery>;
export type UpsertPendudukSementaraBody = Static<
  typeof UpsertPendudukSementaraBody
>;
export type MutasiQuery = Static<typeof MutasiQuery>;
export type CreateMutasiBody = Static<typeof CreateMutasiBody>;

export type KeluargaResponse = {
  id: string;
  no_kk: string;
  rt_id: string;
  rw_id: string;
  rw_no: string;
  rt_no: string;
  alamat: string;
  tgl_kk: string;
  kepala_nama: string | null;
  jumlah_anggota: number;
};

export type PendudukResponse = {
  id: string;
  nik: string;
  keluarga_id: string;
  no_kk: string;
  tgl_kk: string;
  alamat: string;
  rw_id: string;
  rw_no: string;
  rt_id: string;
  rt_no: string;
  no_urut: number;
  kepala_nama: string;
  nama: string;
  hubungan_id: string;
  hubungan_nama: string;
  is_kepala: boolean;
  jenis_kelamin: "L" | "P";
  tempat_lahir: string;
  tgl_lahir: string;
  status_kawin_id: string;
  status_kawin_nama: string;
  tgl_kawin: string | null;
  agama_id: string;
  agama_nama: string;
  etnis_id: string | null;
  etnis_nama: string | null;
  pendidikan_id: string;
  pendidikan_nama: string;
  status_sekolah: "TIDAK_BELUM" | "SEDANG" | "TAMAT";
  pekerjaan_id: string;
  pekerjaan_nama: string;
  gol_darah_id: string | null;
  gol_darah_nama: string | null;
  disabilitas_id: string | null;
  disabilitas_nama: string | null;
  nama_ayah: string;
  nama_ibu: string;
  kewarganegaraan: "WNI" | "WNI_KET" | "WNA";
  tgl_mulai_tinggal: string | null;
  tgl_pindah: string | null;
  status_penduduk: "AKTIF" | "PINDAH" | "MENINGGAL";
  tgl_update: string;
};

export type PendudukSementaraResponse = {
  id: string;
  nik: string | null;
  nama: string;
  jenis_kelamin: "L" | "P";
  tempat_lahir: string;
  tgl_lahir: string;
  status_kawin_id: string;
  status_kawin_nama: string;
  agama_id: string;
  agama_nama: string;
  pendidikan_id: string;
  pendidikan_nama: string;
  pekerjaan_id: string;
  pekerjaan_nama: string;
  kedudukan: string;
  asal_daerah: string;
  kategori_asal: "DALAM_KOTA" | "LUAR_KOTA_JABAR" | "LUAR_JABAR";
  rw_id: string;
  rw_no: string;
  rt_id: string;
  rt_no: string;
  alamat_tujuan: string;
  mulai_tinggal: string;
  selesai_tinggal: string | null;
  maksud_tujuan: string;
  dokumentasi_url: string | null;
  kontak: string;
  dibuat_pada: string;
  diubah_pada: string;
};

export type MutasiResponse = {
  id: string;
  penduduk_id: string;
  nik: string;
  nama: string;
  jenis_kelamin: "L" | "P";
  tempat_lahir: string;
  tgl_lahir: string;
  status_kawin_nama: string;
  agama_nama: string;
  pendidikan_nama: string;
  pekerjaan_nama: string;
  hubungan_nama: string;
  rw_id: string;
  rw_no: string;
  rt_id: string;
  rt_no: string;
  alamat: string;
  jenis: "LAHIR" | "MATI" | "PINDAH" | "DATANG";
  tgl_perubahan: string;
  keterangan: string | null;
  dibuat_pada: string;
};
