import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const roles = pgTable("roles", {
  kode: varchar("kode", { length: 32 }).primaryKey(),
  prefix: varchar("prefix", { length: 32 }).notNull().unique(),
  nama_ui: varchar("nama_ui", { length: 100 }).notNull(),
  label_sidebar: varchar("label_sidebar", { length: 100 }).notNull(),
  inisial: varchar("inisial", { length: 8 }).notNull(),
  deskripsi: text("deskripsi"),
  dibuat_pada: timestamp("dibuat_pada", { withTimezone: true, mode: "string" })
    .notNull()
    .defaultNow(),
  diubah_pada: timestamp("diubah_pada", { withTimezone: true, mode: "string" })
    .notNull()
    .defaultNow(),
});

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  username: varchar("username", { length: 64 }).notNull(),
  password_hash: text("password_hash").notNull(),
  nama_lengkap: varchar("nama_lengkap", { length: 150 }).notNull(),
  role_kode: varchar("role_kode", { length: 32 })
    .notNull()
    .references(() => roles.kode, { onDelete: "restrict" }),
  aktif: boolean("aktif").notNull().default(true),
  dibuat_pada: timestamp("dibuat_pada", { withTimezone: true, mode: "string" })
    .notNull()
    .defaultNow(),
  diubah_pada: timestamp("diubah_pada", { withTimezone: true, mode: "string" })
    .notNull()
    .defaultNow(),
});

export const sessions = pgTable("sessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  user_id: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  token_hash: varchar("token_hash", { length: 64 }).notNull().unique(),
  user_agent: text("user_agent"),
  ip_address: varchar("ip_address", { length: 64 }),
  expires_at: timestamp("expires_at", { withTimezone: true, mode: "string" }).notNull(),
  dibuat_pada: timestamp("dibuat_pada", { withTimezone: true, mode: "string" })
    .notNull()
    .defaultNow(),
});

export const kelurahanProfil = pgTable(
  "kelurahan_profil",
  {
    id: integer("id").primaryKey().default(1),
    nama_aplikasi: varchar("nama_aplikasi", { length: 120 }).notNull(),
    nama_kelurahan: varchar("nama_kelurahan", { length: 120 }).notNull(),
    kecamatan: varchar("kecamatan", { length: 120 }).notNull(),
    kota: varchar("kota", { length: 120 }).notNull(),
    subjudul_topbar: varchar("subjudul_topbar", { length: 200 }).notNull(),
    kode_wilayah_singkat: varchar("kode_wilayah_singkat", { length: 60 }).notNull(),
    alamat: text("alamat"),
    telepon: varchar("telepon", { length: 40 }),
    email: varchar("email", { length: 120 }),
    dibuat_pada: timestamp("dibuat_pada", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
    diubah_pada: timestamp("diubah_pada", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
  },
  (table) => [check("chk_kelurahan_profil_singleton", sql`${table.id} = 1`)]
);
