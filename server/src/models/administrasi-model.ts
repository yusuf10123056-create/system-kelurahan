import { t, type Static } from "elysia";

export const LayananQuery = t.Object({
  kategori: t.Optional(
    t.Union([
      t.Literal("ADMINDUK"),
      t.Literal("CAPIL"),
      t.Literal("PERTANAHAN"),
    ])
  ),
  q: t.Optional(t.String()),
  rw_id: t.Optional(t.String()),
  rt_id: t.Optional(t.String()),
  status: t.Optional(t.String()),
  all: t.Optional(t.String()),
});

export const LayananIdParams = t.Object({
  id: t.String({ format: "uuid", error: "ID layanan tidak valid." }),
});

export const UpsertLayananBody = t.Object({
  kategori: t.Union([
    t.Literal("ADMINDUK"),
    t.Literal("CAPIL"),
    t.Literal("PERTANAHAN"),
  ]),
  jenis_layanan_id: t.String({
    format: "uuid",
    error: "Jenis layanan wajib dipilih.",
  }),
  pemohon_penduduk_id: t.Optional(t.Union([t.String(), t.Null()])),
  nik_pemohon: t.String({
    pattern: "^\\d{16}$",
    error: "NIK pemohon harus tepat 16 digit angka.",
  }),
  nama_pemohon: t.String({
    minLength: 1,
    maxLength: 150,
    error: "Nama pemohon wajib diisi.",
  }),
  nama_pelapor: t.Optional(t.Union([t.String(), t.Null()])),
  terkait_penduduk_id: t.Optional(t.Union([t.String(), t.Null()])),
  nik_terkait: t.Optional(t.Union([t.String(), t.Null()])),
  rt_id: t.String({ format: "uuid", error: "RT wajib dipilih." }),
  luas_tanah_m2: t.Optional(t.Union([t.Numeric({ minimum: 0 }), t.Null()])),
  perihal: t.Optional(t.Union([t.String(), t.Null()])),
  status: t.Union([
    t.Literal("PROSES"),
    t.Literal("SELESAI"),
    t.Literal("DITOLAK"),
  ]),
  tgl_masuk: t.String({
    pattern: "^\\d{4}-\\d{2}-\\d{2}$",
    error: "Tanggal masuk tidak valid.",
  }),
  tgl_selesai: t.Optional(t.Union([t.String(), t.Null()])),
});

export const KejadianQuery = t.Object({
  q: t.Optional(t.String()),
  rw_id: t.Optional(t.String()),
  rt_id: t.Optional(t.String()),
  all: t.Optional(t.String()),
});

export const KejadianIdParams = t.Object({
  id: t.String({ format: "uuid", error: "ID kejadian tidak valid." }),
});

export const UpsertKejadianBody = t.Object({
  tanggal: t.String({
    pattern: "^\\d{4}-\\d{2}-\\d{2}$",
    error: "Format tanggal harus YYYY-MM-DD.",
  }),
  jam: t.String({ minLength: 1, maxLength: 16, error: "Jam wajib diisi." }),
  lokasi: t.String({ minLength: 1, error: "Jalan / lokasi wajib diisi." }),
  rt_id: t.String({ format: "uuid", error: "RT wajib dipilih." }),
  jenis_kejadian_id: t.String({
    format: "uuid",
    error: "Jenis kejadian wajib dipilih.",
  }),
  asal_kejadian: t.Optional(t.Union([t.String(), t.Null()])),
  korban_jiwa: t.Optional(t.Union([t.String(), t.Null()])),
  kerugian_kekayaan: t.Optional(t.Union([t.String(), t.Null()])),
  upaya_penanggulangan: t.String({
    minLength: 1,
    error: "Upaya penanggulangan wajib diisi.",
  }),
  dokumentasi_url: t.Optional(t.Union([t.String(), t.Null()])),
});

export const ProyekQuery = t.Object({
  q: t.Optional(t.String()),
  rw_id: t.Optional(t.String()),
  rt_id: t.Optional(t.String()),
  tahun: t.Optional(t.Numeric()),
  all: t.Optional(t.String()),
});

export const ProyekIdParams = t.Object({
  id: t.String({ format: "uuid", error: "ID proyek tidak valid." }),
});

export const UpsertProyekBody = t.Object({
  tahun: t.Integer({
    minimum: 2000,
    maximum: 2100,
    error: "Tahun proyek harus di antara 2000 dan 2100.",
  }),
  rt_id: t.String({ format: "uuid", error: "RT wajib dipilih." }),
  jenis_proyek: t.String({
    minLength: 1,
    maxLength: 200,
    error: "Jenis proyek wajib diisi.",
  }),
  ukuran: t.String({
    minLength: 1,
    maxLength: 100,
    error: "Ukuran proyek wajib diisi.",
  }),
  sifat_proyek: t.Union([
    t.Literal("BARU"),
    t.Literal("REHAB"),
    t.Literal("PERLUASAN"),
  ]),
  apbd_prov: t.Numeric({
    minimum: 0,
    error: "APBD I tidak boleh negatif.",
  }),
  apbd_kota: t.Numeric({
    minimum: 0,
    error: "APBD II tidak boleh negatif.",
  }),
  swadaya: t.Numeric({
    minimum: 0,
    error: "Swadaya tidak boleh negatif.",
  }),
  keterangan: t.Optional(t.Union([t.String(), t.Null()])),
});

export type LayananQuery = Static<typeof LayananQuery>;
export type UpsertLayananBody = Static<typeof UpsertLayananBody>;
export type KejadianQuery = Static<typeof KejadianQuery>;
export type UpsertKejadianBody = Static<typeof UpsertKejadianBody>;
export type ProyekQuery = Static<typeof ProyekQuery>;
export type UpsertProyekBody = Static<typeof UpsertProyekBody>;

export type LayananResponse = {
  id: string;
  kategori: "ADMINDUK" | "CAPIL" | "PERTANAHAN";
  jenis_layanan_id: string;
  jenis_layanan_nama: string;
  no_registrasi: string;
  pemohon_penduduk_id: string | null;
  nik_pemohon: string;
  nama_pemohon: string;
  nama_pelapor: string | null;
  terkait_penduduk_id: string | null;
  nik_terkait: string | null;
  rw_id: string;
  rw_no: string;
  rt_id: string;
  rt_no: string;
  luas_tanah_m2: number | null;
  perihal: string | null;
  status: "PROSES" | "SELESAI" | "DITOLAK";
  tgl_masuk: string;
  tgl_selesai: string | null;
  dibuat_pada: string;
  diubah_pada: string;
};

export type BukuKejadianResponse = {
  id: string;
  tanggal: string;
  jam: string;
  lokasi: string;
  rw_id: string;
  rw_no: string;
  rt_id: string;
  rt_no: string;
  jenis_kejadian_id: string;
  jenis_kejadian_nama: string;
  asal_kejadian: string | null;
  korban_jiwa: string | null;
  kerugian_kekayaan: string | null;
  upaya_penanggulangan: string;
  dokumentasi_url: string | null;
  dibuat_pada: string;
  diubah_pada: string;
};

export type ProyekResponse = {
  id: string;
  tahun: number;
  rw_id: string;
  rw_no: string;
  rt_id: string;
  rt_no: string;
  jenis_proyek: string;
  ukuran: string;
  sifat_proyek: "BARU" | "REHAB" | "PERLUASAN";
  apbd_prov: number;
  apbd_kota: number;
  swadaya: number;
  total_biaya: number;
  keterangan: string | null;
  dibuat_pada: string;
  diubah_pada: string;
};
