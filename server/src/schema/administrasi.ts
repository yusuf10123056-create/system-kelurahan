import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  foreignKey,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { users } from "./akses";
import { penduduk } from "./kependudukan";
import {
  refAgama,
  refJabatanPengurus,
  refJenisKejadian,
  refJenisLayanan,
  refPekerjaan,
  refPendidikan,
  refSeksiKepengurusan,
  refStatusKawin,
} from "./master";
import { rt, rw } from "./wilayah";

export const layanan = pgTable(
  "layanan",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    kategori: varchar("kategori", { length: 20 }).notNull(),
    jenis_layanan_id: uuid("jenis_layanan_id")
      .notNull()
      .references(() => refJenisLayanan.id, { onDelete: "restrict" }),
    no_registrasi: varchar("no_registrasi", { length: 100 }).notNull(),
    pemohon_penduduk_id: uuid("pemohon_penduduk_id").references(
      () => penduduk.id,
      { onDelete: "restrict" }
    ),
    nik_pemohon: varchar("nik_pemohon", { length: 16 }).notNull(),
    nama_pemohon: varchar("nama_pemohon", { length: 150 }).notNull(),
    nama_pelapor: varchar("nama_pelapor", { length: 150 }),
    terkait_penduduk_id: uuid("terkait_penduduk_id").references(
      () => penduduk.id,
      { onDelete: "restrict" }
    ),
    nik_terkait: varchar("nik_terkait", { length: 16 }),
    rt_id: uuid("rt_id")
      .notNull()
      .references(() => rt.id, { onDelete: "restrict" }),
    luas_tanah_m2: numeric("luas_tanah_m2", { precision: 12, scale: 2 }),
    perihal: text("perihal"),
    status: varchar("status", { length: 20 }).notNull().default("PROSES"),
    tgl_masuk: date("tgl_masuk", { mode: "string" }).notNull(),
    tgl_selesai: date("tgl_selesai", { mode: "string" }),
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
    unique("uq_layanan_kategori_noreg").on(table.kategori, table.no_registrasi),
    foreignKey({
      columns: [table.jenis_layanan_id, table.kategori],
      foreignColumns: [refJenisLayanan.id, refJenisLayanan.kategori],
      name: "fk_layanan_jenis_kategori",
    }).onDelete("restrict"),
    check(
      "chk_layanan_kategori",
      sql`${table.kategori} IN ('ADMINDUK', 'CAPIL', 'PERTANAHAN')`
    ),
    check("chk_layanan_nik_pemohon", sql`${table.nik_pemohon} ~ '^[0-9]{16}$'`),
    check(
      "chk_layanan_nik_terkait",
      sql`${table.nik_terkait} IS NULL OR ${table.nik_terkait} ~ '^[0-9]{16}$'`
    ),
    check(
      "chk_layanan_luas_tanah",
      sql`${table.luas_tanah_m2} IS NULL OR (${table.kategori} = 'PERTANAHAN' AND ${table.luas_tanah_m2} >= 0)`
    ),
    check(
      "chk_layanan_status",
      sql`${table.status} IN ('PROSES', 'SELESAI', 'DITOLAK')`
    ),
    check(
      "chk_layanan_tgl_selesai",
      sql`${table.tgl_selesai} IS NULL OR ${table.tgl_selesai} >= ${table.tgl_masuk}`
    ),
  ]
);

export const bukuKejadian = pgTable("buku_kejadian", {
  id: uuid("id").defaultRandom().primaryKey(),
  tanggal: date("tanggal", { mode: "string" }).notNull(),
  jam: varchar("jam", { length: 16 }).notNull(),
  lokasi: text("lokasi").notNull(),
  rt_id: uuid("rt_id")
    .notNull()
    .references(() => rt.id, { onDelete: "restrict" }),
  jenis_kejadian_id: uuid("jenis_kejadian_id")
    .notNull()
    .references(() => refJenisKejadian.id, { onDelete: "restrict" }),
  asal_kejadian: text("asal_kejadian"),
  korban_jiwa: text("korban_jiwa"),
  kerugian_kekayaan: text("kerugian_kekayaan"),
  upaya_penanggulangan: text("upaya_penanggulangan").notNull(),
  dokumentasi_url: text("dokumentasi_url"),
  dibuat_oleh: uuid("dibuat_oleh")
    .notNull()
    .references(() => users.id, { onDelete: "restrict" }),
  dibuat_pada: timestamp("dibuat_pada", { withTimezone: true, mode: "string" })
    .notNull()
    .defaultNow(),
  diubah_pada: timestamp("diubah_pada", { withTimezone: true, mode: "string" })
    .notNull()
    .defaultNow(),
});

export const proyek = pgTable(
  "proyek",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    tahun: integer("tahun").notNull(),
    rt_id: uuid("rt_id")
      .notNull()
      .references(() => rt.id, { onDelete: "restrict" }),
    jenis_proyek: varchar("jenis_proyek", { length: 200 }).notNull(),
    ukuran: varchar("ukuran", { length: 100 }).notNull(),
    sifat_proyek: varchar("sifat_proyek", { length: 20 }).notNull(),
    apbd_prov: numeric("apbd_prov", { precision: 16, scale: 2 })
      .notNull()
      .default("0"),
    apbd_kota: numeric("apbd_kota", { precision: 16, scale: 2 })
      .notNull()
      .default("0"),
    swadaya: numeric("swadaya", { precision: 16, scale: 2 })
      .notNull()
      .default("0"),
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
      "chk_proyek_tahun",
      sql`${table.tahun} >= 2000 AND ${table.tahun} <= 2100`
    ),
    check(
      "chk_proyek_sifat",
      sql`${table.sifat_proyek} IN ('BARU', 'REHAB', 'PERLUASAN')`
    ),
    check(
      "chk_proyek_dana_nonneg",
      sql`${table.apbd_prov} >= 0 AND ${table.apbd_kota} >= 0 AND ${table.swadaya} >= 0`
    ),
  ]
);

export const skKepengurusan = pgTable(
  "sk_kepengurusan",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    rw_id: uuid("rw_id")
      .notNull()
      .references(() => rw.id, { onDelete: "restrict" }),
    rt_id: uuid("rt_id"),
    penerbit: varchar("penerbit", { length: 150 }).notNull(),
    nomor: varchar("nomor", { length: 100 }).notNull(),
    tanggal: date("tanggal", { mode: "string" }).notNull(),
    masa_bakti_mulai: date("masa_bakti_mulai", { mode: "string" }).notNull(),
    masa_bakti_akhir: date("masa_bakti_akhir", { mode: "string" }).notNull(),
    file_url: text("file_url"),
    dibuat_pada: timestamp("dibuat_pada", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
    diubah_pada: timestamp("diubah_pada", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("uq_sk_penerbit_nomor").on(table.penerbit, table.nomor),
    unique("uq_sk_id_rw").on(table.id, table.rw_id),
    foreignKey({
      columns: [table.rt_id, table.rw_id],
      foreignColumns: [rt.id, rt.rw_id],
      name: "fk_sk_rt_rw",
    }).onDelete("restrict"),
    check(
      "chk_sk_masa_bakti",
      sql`${table.masa_bakti_akhir} >= ${table.masa_bakti_mulai}`
    ),
  ]
);

export const pengurus = pgTable(
  "pengurus",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    rw_id: uuid("rw_id")
      .notNull()
      .references(() => rw.id, { onDelete: "restrict" }),
    rt_id: uuid("rt_id"),
    nama: varchar("nama", { length: 150 }).notNull(),
    jabatan_id: uuid("jabatan_id")
      .notNull()
      .references(() => refJabatanPengurus.id, { onDelete: "restrict" }),
    seksi_id: uuid("seksi_id").references(() => refSeksiKepengurusan.id, {
      onDelete: "restrict",
    }),
    jenis_kelamin: varchar("jenis_kelamin", { length: 1 }).notNull(),
    kontak: varchar("kontak", { length: 50 }).notNull(),
    alamat: text("alamat").notNull(),
    sk_id: uuid("sk_id"),
    aktif: boolean("aktif").notNull().default(true),
    dibuat_pada: timestamp("dibuat_pada", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
    diubah_pada: timestamp("diubah_pada", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    foreignKey({
      columns: [table.rt_id, table.rw_id],
      foreignColumns: [rt.id, rt.rw_id],
      name: "fk_pengurus_rt_rw",
    }).onDelete("restrict"),
    foreignKey({
      columns: [table.sk_id, table.rw_id],
      foreignColumns: [skKepengurusan.id, skKepengurusan.rw_id],
      name: "fk_pengurus_sk_rw",
    }).onDelete("restrict"),
    check("chk_pengurus_jk", sql`${table.jenis_kelamin} IN ('L', 'P')`),
  ]
);

export const linmas = pgTable(
  "linmas",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    rw_id: uuid("rw_id")
      .notNull()
      .references(() => rw.id, { onDelete: "restrict" }),
    rt_id: uuid("rt_id"),
    penduduk_id: uuid("penduduk_id").references(() => penduduk.id, {
      onDelete: "restrict",
    }),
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
    alamat: text("alamat").notNull(),
    jabatan: varchar("jabatan", { length: 100 }).notNull(),
    masa_bakti_akhir: date("masa_bakti_akhir", { mode: "string" }).notNull(),
    foto_url: text("foto_url"),
    kontak: varchar("kontak", { length: 50 }),
    aktif: boolean("aktif").notNull().default(true),
    dibuat_pada: timestamp("dibuat_pada", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
    diubah_pada: timestamp("diubah_pada", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    foreignKey({
      columns: [table.rt_id, table.rw_id],
      foreignColumns: [rt.id, rt.rw_id],
      name: "fk_linmas_rt_rw",
    }).onDelete("restrict"),
    check(
      "chk_linmas_nik_16",
      sql`${table.nik} IS NULL OR ${table.nik} ~ '^[0-9]{16}$'`
    ),
    check("chk_linmas_jk", sql`${table.jenis_kelamin} IN ('L', 'P')`),
  ]
);
