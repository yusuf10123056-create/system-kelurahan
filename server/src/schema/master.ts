import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  integer,
  pgTable,
  timestamp,
  unique,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

const baseMasterColumns = () => ({
  id: uuid("id").defaultRandom().primaryKey(),
  nama: varchar("nama", { length: 150 }).notNull(),
  aktif: boolean("aktif").notNull().default(true),
  urutan: integer("urutan"),
  dibuat_pada: timestamp("dibuat_pada", { withTimezone: true, mode: "string" })
    .notNull()
    .defaultNow(),
  diubah_pada: timestamp("diubah_pada", { withTimezone: true, mode: "string" })
    .notNull()
    .defaultNow(),
});

export const refAgama = pgTable("ref_agama", {
  ...baseMasterColumns(),
});

export const refMataPencaharian = pgTable("ref_mata_pencaharian", {
  ...baseMasterColumns(),
});

export const refPekerjaan = pgTable("ref_pekerjaan", {
  ...baseMasterColumns(),
  mata_pencaharian_id: uuid("mata_pencaharian_id")
    .notNull()
    .references(() => refMataPencaharian.id, { onDelete: "restrict" }),
});

export const refPendidikan = pgTable(
  "ref_pendidikan",
  {
    ...baseMasterColumns(),
    jenjang: varchar("jenjang", { length: 20 }),
  },
  (table) => [
    check(
      "chk_ref_pendidikan_jenjang",
      sql`${table.jenjang} IS NULL OR ${table.jenjang} IN ('PRA', 'DASAR', 'MENENGAH', 'TINGGI')`
    ),
  ]
);

export const refHubunganKeluarga = pgTable("ref_hubungan_keluarga", {
  ...baseMasterColumns(),
  is_kepala: boolean("is_kepala").notNull().default(false),
});

export const refStatusKawin = pgTable("ref_status_kawin", {
  ...baseMasterColumns(),
});

export const refGolDarah = pgTable("ref_gol_darah", {
  ...baseMasterColumns(),
});

export const refEtnis = pgTable("ref_etnis", {
  ...baseMasterColumns(),
});

export const refDisabilitas = pgTable(
  "ref_disabilitas",
  {
    ...baseMasterColumns(),
    kelompok: varchar("kelompok", { length: 20 }).notNull(),
  },
  (table) => [
    check(
      "chk_ref_disabilitas_kelompok",
      sql`${table.kelompok} IN ('FISIK', 'MENTAL')`
    ),
  ]
);

export const refJenisLayanan = pgTable(
  "ref_jenis_layanan",
  {
    ...baseMasterColumns(),
    kategori: varchar("kategori", { length: 20 }).notNull(),
  },
  (table) => [
    check(
      "chk_ref_jenis_layanan_kategori",
      sql`${table.kategori} IN ('ADMINDUK', 'CAPIL', 'PERTANAHAN')`
    ),
    unique("uq_ref_jenis_layanan_id_kategori").on(table.id, table.kategori),
  ]
);

export const refJenisKejadian = pgTable("ref_jenis_kejadian", {
  ...baseMasterColumns(),
});

export const refJabatanPengurus = pgTable(
  "ref_jabatan_pengurus",
  {
    ...baseMasterColumns(),
    tingkat: varchar("tingkat", { length: 20 }).notNull(),
  },
  (table) => [
    check(
      "chk_ref_jabatan_pengurus_tingkat",
      sql`${table.tingkat} IN ('RW', 'RT', 'KEDUANYA')`
    ),
  ]
);

export const refSeksiKepengurusan = pgTable(
  "ref_seksi_kepengurusan",
  {
    ...baseMasterColumns(),
    tingkat: varchar("tingkat", { length: 20 }).notNull(),
  },
  (table) => [
    check(
      "chk_ref_seksi_kepengurusan_tingkat",
      sql`${table.tingkat} IN ('RW', 'RT')`
    ),
  ]
);

export const refJenisUsahaEkonomi = pgTable("ref_jenis_usaha_ekonomi", {
  ...baseMasterColumns(),
});
