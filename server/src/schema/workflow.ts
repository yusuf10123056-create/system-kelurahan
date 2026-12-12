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
import { roles, users } from "./akses";
import { rt, rw } from "./wilayah";

export const rencana = pgTable(
  "rencana",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    jenis: varchar("jenis", { length: 20 }).notNull(),
    parent_id: uuid("parent_id"),
    tahun: integer("tahun").notNull(),
    bidang_role_kode: varchar("bidang_role_kode", { length: 32 })
      .notNull()
      .references(() => roles.kode, { onDelete: "restrict" }),
    nama: varchar("nama", { length: 255 }).notNull(),
    penanggung_jawab: varchar("penanggung_jawab", { length: 150 }).notNull(),
    anggaran: numeric("anggaran", { precision: 16, scale: 2 })
      .notNull()
      .default("0"),
    lokasi_rw_id: uuid("lokasi_rw_id").references(() => rw.id, {
      onDelete: "restrict",
    }),
    lokasi_rt_id: uuid("lokasi_rt_id"),
    lokasi_teks: text("lokasi_teks").notNull(),
    tgl_mulai: date("tgl_mulai", { mode: "string" }),
    tgl_selesai: date("tgl_selesai", { mode: "string" }),
    status: varchar("status", { length: 20 }).notNull().default("DRAF"),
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
    foreignKey({
      columns: [table.parent_id],
      foreignColumns: [table.id],
      name: "fk_rencana_parent",
    }).onDelete("restrict"),
    foreignKey({
      columns: [table.lokasi_rt_id, table.lokasi_rw_id],
      foreignColumns: [rt.id, rt.rw_id],
      name: "fk_rencana_lokasi_rt_rw",
    }).onDelete("restrict"),
    check(
      "chk_rencana_jenis",
      sql`${table.jenis} IN ('PROGRAM_KERJA', 'RENCANA_GIAT')`
    ),
    check(
      "chk_rencana_tahun",
      sql`${table.tahun} >= 2000 AND ${table.tahun} <= 2100`
    ),
    check("chk_rencana_anggaran_nonneg", sql`${table.anggaran} >= 0`),
    check(
      "chk_rencana_status",
      sql`${table.status} IN ('DRAF', 'DIAJUKAN', 'DIVERIFIKASI', 'REVISI', 'DISETUJUI', 'DITOLAK')`
    ),
    check(
      "chk_rencana_parent_rule",
      sql`(${table.jenis} = 'PROGRAM_KERJA' AND ${table.parent_id} IS NULL) OR (${table.jenis} = 'RENCANA_GIAT' AND (${table.parent_id} IS NULL OR ${table.parent_id} <> ${table.id}))`
    ),
    check(
      "chk_rencana_lokasi_rt_butuh_rw",
      sql`${table.lokasi_rt_id} IS NULL OR ${table.lokasi_rw_id} IS NOT NULL`
    ),
    check(
      "chk_rencana_tgl",
      sql`${table.tgl_selesai} IS NULL OR ${table.tgl_mulai} IS NULL OR ${table.tgl_selesai} >= ${table.tgl_mulai}`
    ),
  ]
);

export const rencanaRiwayat = pgTable("rencana_riwayat", {
  id: uuid("id").defaultRandom().primaryKey(),
  rencana_id: uuid("rencana_id")
    .notNull()
    .references(() => rencana.id, { onDelete: "cascade" }),
  dari_status: varchar("dari_status", { length: 20 }).notNull(),
  ke_status: varchar("ke_status", { length: 20 }).notNull(),
  oleh_user_id: uuid("oleh_user_id")
    .notNull()
    .references(() => users.id, { onDelete: "restrict" }),
  catatan: text("catatan"),
  waktu: timestamp("waktu", { withTimezone: true, mode: "string" })
    .notNull()
    .defaultNow(),
});

export const suratMasuk = pgTable(
  "surat_masuk",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    tahun: integer("tahun").notNull(),
    nomor_urut: integer("nomor_urut").notNull(),
    no_agenda: varchar("no_agenda", { length: 50 }).notNull().unique(),
    nomor_surat: varchar("nomor_surat", { length: 120 }).notNull(),
    tgl_surat: date("tgl_surat", { mode: "string" }).notNull(),
    tgl_diterima: date("tgl_diterima", { mode: "string" }).notNull(),
    asal_instansi: varchar("asal_instansi", { length: 200 }).notNull(),
    perihal: text("perihal").notNull(),
    sifat: varchar("sifat", { length: 20 }).notNull(),
    file_url: text("file_url"),
    status_disposisi: varchar("status_disposisi", { length: 30 })
      .notNull()
      .default("DITERIMA"),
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
    unique("uq_surat_masuk_tahun_urut").on(table.tahun, table.nomor_urut),
    check(
      "chk_surat_masuk_tahun",
      sql`${table.tahun} >= 2000 AND ${table.tahun} <= 2100`
    ),
    check("chk_surat_masuk_urut_pos", sql`${table.nomor_urut} >= 1`),
    check(
      "chk_surat_masuk_tgl",
      sql`${table.tgl_diterima} >= ${table.tgl_surat}`
    ),
    check(
      "chk_surat_masuk_sifat",
      sql`${table.sifat} IN ('BIASA', 'PENTING', 'SEGERA', 'RAHASIA')`
    ),
    check(
      "chk_surat_masuk_status_disposisi",
      sql`${table.status_disposisi} IN ('DITERIMA', 'MENUNGGU_DISPOSISI', 'DIDISPOSISIKAN', 'SELESAI')`
    ),
  ]
);

export const disposisi = pgTable(
  "disposisi",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    surat_id: uuid("surat_id")
      .notNull()
      .references(() => suratMasuk.id, { onDelete: "cascade" }),
    dari_user_id: uuid("dari_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    kepada_role_kode: varchar("kepada_role_kode", { length: 32 })
      .notNull()
      .references(() => roles.kode, { onDelete: "restrict" }),
    instruksi: text("instruksi").notNull(),
    batas_waktu: date("batas_waktu", { mode: "string" }),
    status: varchar("status", { length: 20 }).notNull().default("MENUNGGU"),
    catatan_tindak_lanjut: text("catatan_tindak_lanjut"),
    dibuat_pada: timestamp("dibuat_pada", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
    diubah_pada: timestamp("diubah_pada", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("uq_disposisi_surat_role").on(table.surat_id, table.kepada_role_kode),
    check(
      "chk_disposisi_status",
      sql`${table.status} IN ('MENUNGGU', 'SELESAI')`
    ),
  ]
);

export const suratKeluar = pgTable(
  "surat_keluar",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    tahun: integer("tahun").notNull(),
    nomor_urut: integer("nomor_urut").notNull(),
    no_agenda: varchar("no_agenda", { length: 50 }).notNull().unique(),
    nomor_surat: varchar("nomor_surat", { length: 120 }).notNull(),
    tanggal: date("tanggal", { mode: "string" }).notNull(),
    tujuan_instansi: varchar("tujuan_instansi", { length: 200 }).notNull(),
    perihal: text("perihal").notNull(),
    sifat: varchar("sifat", { length: 20 }).notNull(),
    pembuat_role_kode: varchar("pembuat_role_kode", { length: 32 })
      .notNull()
      .references(() => roles.kode, { onDelete: "restrict" }),
    dibuat_oleh: uuid("dibuat_oleh")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    file_url: text("file_url"),
    status: varchar("status", { length: 30 }).notNull().default("DRAF"),
    dibuat_pada: timestamp("dibuat_pada", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
    diubah_pada: timestamp("diubah_pada", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("uq_surat_keluar_tahun_urut").on(table.tahun, table.nomor_urut),
    check(
      "chk_surat_keluar_tahun",
      sql`${table.tahun} >= 2000 AND ${table.tahun} <= 2100`
    ),
    check("chk_surat_keluar_urut_pos", sql`${table.nomor_urut} >= 1`),
    check(
      "chk_surat_keluar_sifat",
      sql`${table.sifat} IN ('BIASA', 'PENTING', 'SEGERA', 'RAHASIA')`
    ),
    check(
      "chk_surat_keluar_status",
      sql`${table.status} IN ('DRAF', 'MENUNGGU_PERSETUJUAN', 'DISETUJUI', 'TERKIRIM', 'DITOLAK')`
    ),
  ]
);

export const laporan = pgTable(
  "laporan",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    role_kode: varchar("role_kode", { length: 32 })
      .notNull()
      .references(() => roles.kode, { onDelete: "restrict" }),
    jenis: varchar("jenis", { length: 100 }).notNull(),
    periode: varchar("periode", { length: 50 }).notNull(),
    ringkasan: text("ringkasan").notNull(),
    file_url: text("file_url"),
    status: varchar("status", { length: 20 }).notNull().default("DRAF"),
    catatan_lurah: text("catatan_lurah"),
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
    unique("uq_laporan_role_jenis_periode").on(
      table.role_kode,
      table.jenis,
      table.periode
    ),
    check(
      "chk_laporan_status",
      sql`${table.status} IN ('DRAF', 'DIKIRIM', 'DITERIMA', 'DIKEMBALIKAN')`
    ),
  ]
);

export const notifikasi = pgTable("notifikasi", {
  id: uuid("id").defaultRandom().primaryKey(),
  role_kode: varchar("role_kode", { length: 32 })
    .notNull()
    .references(() => roles.kode, { onDelete: "restrict" }),
  judul: varchar("judul", { length: 200 }).notNull(),
  pesan: text("pesan").notNull(),
  dibaca: boolean("dibaca").notNull().default(false),
  tautan: text("tautan"),
  dibuat_pada: timestamp("dibuat_pada", { withTimezone: true, mode: "string" })
    .notNull()
    .defaultNow(),
  diubah_pada: timestamp("diubah_pada", { withTimezone: true, mode: "string" })
    .notNull()
    .defaultNow(),
});

export const auditLog = pgTable(
  "audit_log",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    waktu: timestamp("waktu", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
    user_id: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    pengguna: varchar("pengguna", { length: 150 }).notNull(),
    role_kode: varchar("role_kode", { length: 32 })
      .notNull()
      .references(() => roles.kode, { onDelete: "restrict" }),
    aksi: varchar("aksi", { length: 20 }).notNull(),
    entitas: varchar("entitas", { length: 100 }).notNull(),
    entitas_id: varchar("entitas_id", { length: 100 }),
    keterangan: text("keterangan").notNull(),
  },
  (table) => [
    check(
      "chk_audit_log_aksi",
      sql`${table.aksi} IN ('TAMBAH', 'UBAH', 'HAPUS', 'NONAKTIF', 'EKSPOR', 'LOGIN', 'LOGOUT', 'RESET')`
    ),
  ]
);
