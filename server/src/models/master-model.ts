import { t, type Static } from "elysia";

export const MASTER_SLUGS = [
  "agama",
  "mata-pencaharian",
  "pekerjaan",
  "pendidikan",
  "hubungan-keluarga",
  "status-perkawinan",
  "golongan-darah",
  "etnis",
  "disabilitas",
  "jenis-layanan",
  "jenis-kejadian",
  "jabatan-pengurus",
  "seksi-kepengurusan",
  "jenis-usaha-ekonomi",
] as const;

export type MasterSlug = (typeof MASTER_SLUGS)[number];

export const MasterSlugParams = t.Object({
  slug: t.String({ minLength: 1 }),
});

export const MasterIdParams = t.Object({
  slug: t.String({ minLength: 1 }),
  id: t.String({ format: "uuid", error: "ID data master tidak valid." }),
});

export const MasterListQuery = t.Object({
  q: t.Optional(t.String()),
  aktif: t.Optional(t.String()),
});

export const UpsertMasterBody = t.Object({
  nama: t.String({ minLength: 1, maxLength: 150, error: "Nama wajib diisi." }),
  urutan: t.Optional(t.Union([t.Numeric({ minimum: 1 }), t.Null()])),
  jenjang: t.Optional(
    t.Union([
      t.Literal("PRA"),
      t.Literal("DASAR"),
      t.Literal("MENENGAH"),
      t.Literal("TINGGI"),
    ])
  ),
  kelompok: t.Optional(t.Union([t.Literal("FISIK"), t.Literal("MENTAL")])),
  kategori: t.Optional(
    t.Union([
      t.Literal("ADMINDUK"),
      t.Literal("CAPIL"),
      t.Literal("PERTANAHAN"),
    ])
  ),
  tingkat: t.Optional(
    t.Union([t.Literal("RW"), t.Literal("RT"), t.Literal("KEDUANYA")])
  ),
  mata_pencaharian_id: t.Optional(t.String()),
  is_kepala: t.Optional(t.Boolean()),
});

export const ToggleMasterStatusBody = t.Object({
  aktif: t.Boolean(),
});

export type MasterListQuery = Static<typeof MasterListQuery>;
export type UpsertMasterBody = Static<typeof UpsertMasterBody>;
export type ToggleMasterStatusBody = Static<typeof ToggleMasterStatusBody>;

export type MasterItemResponse = {
  id: string;
  nama: string;
  aktif: boolean;
  urutan: number | null;
  used_count: number;
  jenjang?: "PRA" | "DASAR" | "MENENGAH" | "TINGGI" | null;
  kelompok?: "FISIK" | "MENTAL" | null;
  kategori?: "ADMINDUK" | "CAPIL" | "PERTANAHAN" | null;
  tingkat?: "RW" | "RT" | "KEDUANYA" | null;
  mata_pencaharian_id?: string | null;
  mata_pencaharian_nama?: string | null;
  is_kepala?: boolean;
  dibuat_pada: string;
  diubah_pada: string;
};

export type MasterReadinessMap = Record<
  | "rw"
  | "rt"
  | "agama"
  | "mata_pencaharian"
  | "pekerjaan"
  | "pendidikan"
  | "hubungan_keluarga"
  | "status_kawin"
  | "gol_darah"
  | "etnis"
  | "disabilitas"
  | "jenis_layanan"
  | "jenis_kejadian"
  | "jabatan_pengurus"
  | "seksi_kepengurusan",
  boolean
>;
