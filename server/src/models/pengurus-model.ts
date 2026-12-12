import { t, type Static } from "elysia";

export const EntityIdParams = t.Object({
  id: t.String({ format: "uuid", error: "ID tidak valid." }),
});

export const UpsertSkBody = t.Object({
  rw_id: t.String({ format: "uuid", error: "RW wajib dipilih." }),
  penerbit: t.String({
    minLength: 1,
    maxLength: 150,
    error: "Penerbit SK wajib diisi.",
  }),
  nomor: t.String({
    minLength: 1,
    maxLength: 100,
    error: "Nomor SK wajib diisi.",
  }),
  tanggal: t.String({
    pattern: "^\\d{4}-\\d{2}-\\d{2}$",
    error: "Tanggal SK tidak valid.",
  }),
  masa_bakti_mulai: t.String({
    pattern: "^\\d{4}-\\d{2}-\\d{2}$",
    error: "Masa bakti mulai tidak valid.",
  }),
  masa_bakti_akhir: t.String({
    pattern: "^\\d{4}-\\d{2}-\\d{2}$",
    error: "Masa bakti akhir tidak valid.",
  }),
  file_url: t.Optional(t.Union([t.String(), t.Null()])),
});

export const PengurusQuery = t.Object({
  tingkat: t.Optional(t.Union([t.Literal("RW"), t.Literal("RT")])),
  rw_id: t.Optional(t.String()),
  rt_id: t.Optional(t.String()),
  q: t.Optional(t.String()),
});

export const UpsertPengurusBody = t.Object({
  rw_id: t.String({ format: "uuid", error: "RW wajib dipilih." }),
  rt_id: t.Optional(t.Union([t.String(), t.Null()])),
  nama: t.String({ minLength: 1, maxLength: 150, error: "Nama wajib diisi." }),
  jabatan_id: t.String({ format: "uuid", error: "Jabatan wajib dipilih." }),
  seksi_id: t.Optional(t.Union([t.String(), t.Null()])),
  jenis_kelamin: t.Union([t.Literal("L"), t.Literal("P")]),
  kontak: t.String({ maxLength: 50 }),
  alamat: t.String({ minLength: 1, error: "Alamat wajib diisi." }),
  sk_id: t.Optional(t.Union([t.String(), t.Null()])),
  aktif: t.Optional(t.Boolean()),
});

export const LinmasQuery = t.Object({
  q: t.Optional(t.String()),
  rw_id: t.Optional(t.String()),
  rt_id: t.Optional(t.String()),
});

export const UpsertLinmasBody = t.Object({
  rw_id: t.String({ format: "uuid", error: "RW wajib dipilih." }),
  rt_id: t.Optional(t.Union([t.String(), t.Null()])),
  penduduk_id: t.Optional(t.Union([t.String(), t.Null()])),
  nik: t.Optional(t.Union([t.String(), t.Null()])),
  nama: t.String({ minLength: 1, maxLength: 150, error: "Nama wajib diisi." }),
  jenis_kelamin: t.Union([t.Literal("L"), t.Literal("P")]),
  tempat_lahir: t.String({ minLength: 1, maxLength: 100 }),
  tgl_lahir: t.String({ pattern: "^\\d{4}-\\d{2}-\\d{2}$" }),
  status_kawin_id: t.String({ format: "uuid" }),
  agama_id: t.String({ format: "uuid" }),
  pendidikan_id: t.String({ format: "uuid" }),
  pekerjaan_id: t.String({ format: "uuid" }),
  alamat: t.String({ minLength: 1 }),
  jabatan: t.String({ minLength: 1, maxLength: 100 }),
  masa_bakti_akhir: t.String({ pattern: "^\\d{4}-\\d{2}-\\d{2}$" }),
  foto_url: t.Optional(t.Union([t.String(), t.Null()])),
  kontak: t.Optional(t.Union([t.String(), t.Null()])),
  aktif: t.Optional(t.Boolean()),
});

export type UpsertSkBody = Static<typeof UpsertSkBody>;
export type PengurusQuery = Static<typeof PengurusQuery>;
export type UpsertPengurusBody = Static<typeof UpsertPengurusBody>;
export type LinmasQuery = Static<typeof LinmasQuery>;
export type UpsertLinmasBody = Static<typeof UpsertLinmasBody>;

export type SkKepengurusanResponse = {
  id: string;
  rw_id: string;
  rw_no: string;
  rt_id: string | null;
  penerbit: string;
  nomor: string;
  tanggal: string;
  masa_bakti_mulai: string;
  masa_bakti_akhir: string;
  file_url: string | null;
  pengurus_count: number;
  dibuat_pada: string;
  diubah_pada: string;
};

export type PengurusResponse = {
  id: string;
  rw_id: string;
  rw_no: string;
  rt_id: string | null;
  rt_no: string | null;
  nama: string;
  jabatan_id: string;
  jabatan_nama: string;
  seksi_id: string | null;
  seksi_nama: string | null;
  jenis_kelamin: "L" | "P";
  kontak: string;
  alamat: string;
  sk_id: string | null;
  sk_nomor: string | null;
  sk_tanggal: string | null;
  sk_masa_bakti_mulai: string | null;
  sk_masa_bakti_akhir: string | null;
  aktif: boolean;
  dibuat_pada: string;
  diubah_pada: string;
};

export type LinmasResponse = {
  id: string;
  rw_id: string;
  rw_no: string;
  rt_id: string | null;
  rt_no: string | null;
  penduduk_id: string | null;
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
  alamat: string;
  jabatan: string;
  masa_bakti_akhir: string;
  foto_url: string | null;
  kontak: string | null;
  aktif: boolean;
  dibuat_pada: string;
  diubah_pada: string;
};
