import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { users } from "./akses";
import {
  refAgama,
  refDisabilitas,
  refEtnis,
  refGolDarah,
  refHubunganKeluarga,
  refPekerjaan,
  refPendidikan,
  refStatusKawin,
} from "./master";
import { rt } from "./wilayah";

export const keluarga = pgTable(
  "keluarga",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    no_kk: varchar("no_kk", { length: 16 }).notNull().unique(),
    rt_id: uuid("rt_id")
      .notNull()
      .references(() => rt.id, { onDelete: "restrict" }),
    alamat: text("alamat").notNull(),
    tgl_kk: date("tgl_kk", { mode: "string" }).notNull(),
    dibuat_pada: timestamp("dibuat_pada", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
    diubah_pada: timestamp("diubah_pada", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check("chk_keluarga_no_kk_16", sql`${table.no_kk} ~ '^[0-9]{16}$'`),
  ]
);

export const penduduk = pgTable(
  "penduduk",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    nik: varchar("nik", { length: 16 }).notNull().unique(),
    keluarga_id: uuid("keluarga_id")
      .notNull()
      .references(() => keluarga.id, { onDelete: "restrict" }),
    no_urut: integer("no_urut").notNull(),
    nama: varchar("nama", { length: 150 }).notNull(),
    hubungan_id: uuid("hubungan_id")
      .notNull()
      .references(() => refHubunganKeluarga.id, { onDelete: "restrict" }),
    is_kepala: boolean("is_kepala").notNull().default(false),
    jenis_kelamin: varchar("jenis_kelamin", { length: 1 }).notNull(),
    tempat_lahir: varchar("tempat_lahir", { length: 100 }).notNull(),
    tgl_lahir: date("tgl_lahir", { mode: "string" }).notNull(),
    status_kawin_id: uuid("status_kawin_id")
      .notNull()
      .references(() => refStatusKawin.id, { onDelete: "restrict" }),
    tgl_kawin: date("tgl_kawin", { mode: "string" }),
    agama_id: uuid("agama_id")
      .notNull()
      .references(() => refAgama.id, { onDelete: "restrict" }),
    etnis_id: uuid("etnis_id").references(() => refEtnis.id, {
      onDelete: "restrict",
    }),
    pendidikan_id: uuid("pendidikan_id")
      .notNull()
      .references(() => refPendidikan.id, { onDelete: "restrict" }),
    status_sekolah: varchar("status_sekolah", { length: 20 }).notNull(),
    pekerjaan_id: uuid("pekerjaan_id")
      .notNull()
      .references(() => refPekerjaan.id, { onDelete: "restrict" }),
    gol_darah_id: uuid("gol_darah_id").references(() => refGolDarah.id, {
      onDelete: "restrict",
    }),
    nama_ayah: varchar("nama_ayah", { length: 150 }).notNull(),
    nama_ibu: varchar("nama_ibu", { length: 150 }).notNull(),
    disabilitas_id: uuid("disabilitas_id").references(() => refDisabilitas.id, {
      onDelete: "restrict",
    }),
    kewarganegaraan: varchar("kewarganegaraan", { length: 20 })
      .notNull()
      .default("WNI"),
    tgl_mulai_tinggal: date("tgl_mulai_tinggal", { mode: "string" }),
    tgl_pindah: date("tgl_pindah", { mode: "string" }),
    status_penduduk: varchar("status_penduduk", { length: 20 })
      .notNull()
      .default("AKTIF"),
    tgl_update: date("tgl_update", { mode: "string" })
      .notNull()
      .default(sql`CURRENT_DATE`),
    dibuat_pada: timestamp("dibuat_pada", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
    diubah_pada: timestamp("diubah_pada", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("uq_penduduk_keluarga_no_urut").on(table.keluarga_id, table.no_urut),
    check("chk_penduduk_nik_16", sql`${table.nik} ~ '^[0-9]{16}$'`),
    check("chk_penduduk_no_urut_pos", sql`${table.no_urut} >= 1`),
    check("chk_penduduk_jk", sql`${table.jenis_kelamin} IN ('L', 'P')`),
    check(
      "chk_penduduk_status_sekolah",
      sql`${table.status_sekolah} IN ('TIDAK_BELUM', 'SEDANG', 'TAMAT')`
    ),
    check(
      "chk_penduduk_kewarganegaraan",
      sql`${table.kewarganegaraan} IN ('WNI', 'WNI_KET', 'WNA')`
    ),
    check(
      "chk_penduduk_status",
      sql`${table.status_penduduk} IN ('AKTIF', 'PINDAH', 'MENINGGAL')`
    ),
    check(
      "chk_penduduk_tgl_kawin",
      sql`${table.tgl_kawin} IS NULL OR ${table.tgl_kawin} >= ${table.tgl_lahir}`
    ),
    check(
      "chk_penduduk_tgl_mulai_tinggal",
      sql`${table.tgl_mulai_tinggal} IS NULL OR ${table.tgl_mulai_tinggal} >= ${table.tgl_lahir}`
    ),
    check(
      "chk_penduduk_tgl_pindah",
      sql`${table.tgl_pindah} IS NULL OR ${table.tgl_pindah} >= ${table.tgl_lahir}`
    ),
  ]
);

export const pendudukSementara = pgTable(
  "penduduk_sementara",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    nik: varchar("nik", { length: 16 }),
    nama: varchar("nama", { length: 150 }).notNull(),
    jenis_kelamin: varchar("jenis_kelamin", { length: 1 }).notNull(),
    tempat_lahir: varchar("tempat_lahir", { length: 100 }).notNull(),
    tgl_lahir: date("tgl_lahir", { mode: "string" }).notNull(),
    status_kawin_id: uuid("status_kawin_id")
      .notNull()
      .references(() => refStatusKawin.id, { onDelete: "restrict" }),
    agama_id: uuid("agama_id")
      .notNull()
      .references(() => refAgama.id, { onDelete: "restrict" }),
    pendidikan_id: uuid("pendidikan_id")
      .notNull()
      .references(() => refPendidikan.id, { onDelete: "restrict" }),
    pekerjaan_id: uuid("pekerjaan_id")
      .notNull()
      .references(() => refPekerjaan.id, { onDelete: "restrict" }),
    kedudukan: varchar("kedudukan", { length: 100 }).notNull(),
    asal_daerah: varchar("asal_daerah", { length: 200 }).notNull(),
    kategori_asal: varchar("kategori_asal", { length: 30 }),
    rt_id: uuid("rt_id")
      .notNull()
      .references(() => rt.id, { onDelete: "restrict" }),
    alamat_tujuan: text("alamat_tujuan").notNull(),
    mulai_tinggal: date("mulai_tinggal", { mode: "string" }).notNull(),
    selesai_tinggal: date("selesai_tinggal", { mode: "string" }),
    maksud_tujuan: text("maksud_tujuan").notNull(),
    dokumentasi_url: text("dokumentasi_url"),
    kontak: varchar("kontak", { length: 50 }).notNull(),
    dibuat_pada: timestamp("dibuat_pada", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
    diubah_pada: timestamp("diubah_pada", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "chk_penduduk_sementara_nik_16",
      sql`${table.nik} IS NULL OR ${table.nik} ~ '^[0-9]{16}$'`
    ),
    check(
      "chk_penduduk_sementara_jk",
      sql`${table.jenis_kelamin} IN ('L', 'P')`
    ),
    check(
      "chk_penduduk_sementara_kategori_asal",
      sql`${table.kategori_asal} IS NULL OR ${table.kategori_asal} IN ('DALAM_KOTA', 'LUAR_KOTA_JABAR', 'LUAR_JABAR')`
    ),
    check(
      "chk_penduduk_sementara_mulai",
      sql`${table.mulai_tinggal} >= ${table.tgl_lahir}`
    ),
    check(
      "chk_penduduk_sementara_selesai",
      sql`${table.selesai_tinggal} IS NULL OR ${table.selesai_tinggal} >= ${table.mulai_tinggal}`
    ),
  ]
);

export const mutasiPenduduk = pgTable(
  "mutasi_penduduk",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    penduduk_id: uuid("penduduk_id")
      .notNull()
      .references(() => penduduk.id, { onDelete: "restrict" }),
    jenis: varchar("jenis", { length: 20 }).notNull(),
    tgl_perubahan: date("tgl_perubahan", { mode: "string" }).notNull(),
    rt_id: uuid("rt_id")
      .notNull()
      .references(() => rt.id, { onDelete: "restrict" }),
    alamat: text("alamat").notNull(),
    keterangan: text("keterangan"),
    dibuat_oleh: uuid("dibuat_oleh")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    dibuat_pada: timestamp("dibuat_pada", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
    diubah_pada: timestamp("diubah_pada", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "chk_mutasi_penduduk_jenis",
      sql`${table.jenis} IN ('LAHIR', 'MATI', 'PINDAH', 'DATANG')`
    ),
  ]
);
