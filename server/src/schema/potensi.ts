import { sql } from "drizzle-orm";
import {
  boolean,
  check,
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
import { rt } from "./wilayah";

export const potensiPeriode = pgTable(
  "potensi_periode",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    tahun: integer("tahun").notNull(),
    semester: integer("semester").notNull(),
    status: varchar("status", { length: 20 }).notNull().default("TERBUKA"),
    dikunci_oleh: uuid("dikunci_oleh").references(() => users.id, {
      onDelete: "restrict",
    }),
    dikunci_pada: timestamp("dikunci_pada", { withTimezone: true, mode: "string" }),
    dibuat_pada: timestamp("dibuat_pada", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
    diubah_pada: timestamp("diubah_pada", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("uq_potensi_periode_tahun_semester").on(table.tahun, table.semester),
    check(
      "chk_potensi_periode_tahun",
      sql`${table.tahun} >= 2000 AND ${table.tahun} <= 2100`
    ),
    check("chk_potensi_periode_semester", sql`${table.semester} IN (1, 2)`),
    check(
      "chk_potensi_periode_status",
      sql`${table.status} IN ('TERBUKA', 'DIKUNCI')`
    ),
    check(
      "chk_potensi_periode_dikunci_konsisten",
      sql`(${table.status} = 'DIKUNCI' AND ${table.dikunci_pada} IS NOT NULL) OR (${table.status} = 'TERBUKA' AND ${table.dikunci_pada} IS NULL)`
    ),
  ]
);

export const potensiBab = pgTable("potensi_bab", {
  kode: varchar("kode", { length: 16 }).primaryKey(),
  nama: varchar("nama", { length: 150 }).notNull().unique(),
  urutan: integer("urutan").notNull(),
  dibuat_pada: timestamp("dibuat_pada", { withTimezone: true, mode: "string" })
    .notNull()
    .defaultNow(),
  diubah_pada: timestamp("diubah_pada", { withTimezone: true, mode: "string" })
    .notNull()
    .defaultNow(),
});

export const potensiSubbab = pgTable("potensi_subbab", {
  kode: varchar("kode", { length: 32 }).primaryKey(),
  bab_kode: varchar("bab_kode", { length: 16 })
    .notNull()
    .references(() => potensiBab.kode, { onDelete: "restrict" }),
  nama: varchar("nama", { length: 200 }).notNull(),
  owner_role_kode: varchar("owner_role_kode", { length: 32 })
    .notNull()
    .references(() => roles.kode, { onDelete: "restrict" }),
  urutan: integer("urutan").notNull(),
  dibuat_pada: timestamp("dibuat_pada", { withTimezone: true, mode: "string" })
    .notNull()
    .defaultNow(),
  diubah_pada: timestamp("diubah_pada", { withTimezone: true, mode: "string" })
    .notNull()
    .defaultNow(),
});

export const indikator = pgTable(
  "indikator",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    kode: varchar("kode", { length: 40 }).notNull().unique(),
    subbab_kode: varchar("subbab_kode", { length: 32 })
      .notNull()
      .references(() => potensiSubbab.kode, { onDelete: "restrict" }),
    label: varchar("label", { length: 255 }).notNull(),
    satuan: varchar("satuan", { length: 60 }).notNull(),
    tipe_input: varchar("tipe_input", { length: 20 }).notNull(),
    sumber: varchar("sumber", { length: 20 }).notNull().default("INPUT"),
    urutan: integer("urutan").notNull(),
    aktif: boolean("aktif").notNull().default(true),
    dibuat_pada: timestamp("dibuat_pada", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
    diubah_pada: timestamp("diubah_pada", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check(
      "chk_indikator_tipe_input",
      sql`${table.tipe_input} IN ('NUMBER', 'ENUM', 'TEXT')`
    ),
    check("chk_indikator_sumber", sql`${table.sumber} IN ('INPUT', 'TURUNAN')`),
  ]
);

export const indikatorKomponen = pgTable(
  "indikator_komponen",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    indikator_id: uuid("indikator_id")
      .notNull()
      .references(() => indikator.id, { onDelete: "cascade" }),
    kode: varchar("kode", { length: 64 }).notNull(),
    label: varchar("label", { length: 150 }).notNull(),
    urutan: integer("urutan").notNull().default(1),
  },
  (table) => [
    unique("uq_indikator_komponen_kode").on(table.indikator_id, table.kode),
    unique("uq_indikator_komponen_id_indikator").on(
      table.id,
      table.indikator_id
    ),
  ]
);

export const indikatorOpsi = pgTable(
  "indikator_opsi",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    indikator_id: uuid("indikator_id")
      .notNull()
      .references(() => indikator.id, { onDelete: "cascade" }),
    nilai: varchar("nilai", { length: 150 }).notNull(),
    urutan: integer("urutan").notNull().default(1),
  },
  (table) => [
    unique("uq_indikator_opsi_nilai").on(table.indikator_id, table.nilai),
  ]
);

export const potensiNilai = pgTable(
  "potensi_nilai",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    periode_id: uuid("periode_id")
      .notNull()
      .references(() => potensiPeriode.id, { onDelete: "restrict" }),
    rt_id: uuid("rt_id")
      .notNull()
      .references(() => rt.id, { onDelete: "restrict" }),
    indikator_id: uuid("indikator_id")
      .notNull()
      .references(() => indikator.id, { onDelete: "restrict" }),
    komponen_id: uuid("komponen_id").notNull(),
    nilai_num: numeric("nilai_num", { precision: 16, scale: 4 }),
    nilai_text: text("nilai_text"),
    diubah_oleh: uuid("diubah_oleh")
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
    unique("uq_potensi_nilai_periode_rt_komponen").on(
      table.periode_id,
      table.rt_id,
      table.komponen_id
    ),
    foreignKey({
      columns: [table.komponen_id, table.indikator_id],
      foreignColumns: [
        indikatorKomponen.id,
        indikatorKomponen.indikator_id,
      ],
      name: "fk_potensi_nilai_komponen_indikator",
    }).onDelete("restrict"),
    check(
      "chk_potensi_nilai_nonneg",
      sql`${table.nilai_num} IS NULL OR ${table.nilai_num} >= 0`
    ),
    check(
      "chk_potensi_nilai_terisi",
      sql`${table.nilai_num} IS NOT NULL OR (${table.nilai_text} IS NOT NULL AND btrim(${table.nilai_text}) <> '')`
    ),
  ]
);
