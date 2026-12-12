import {
  boolean,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const rw = pgTable("rw", {
  id: uuid("id").defaultRandom().primaryKey(),
  no: varchar("no", { length: 10 }).notNull().unique(),
  nama: varchar("nama", { length: 100 }).notNull(),
  keterangan: text("keterangan"),
  aktif: boolean("aktif").notNull().default(true),
  urutan: integer("urutan"),
  dibuat_pada: timestamp("dibuat_pada", { withTimezone: true, mode: "string" })
    .notNull()
    .defaultNow(),
  diubah_pada: timestamp("diubah_pada", { withTimezone: true, mode: "string" })
    .notNull()
    .defaultNow(),
});

export const rt = pgTable(
  "rt",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    rw_id: uuid("rw_id")
      .notNull()
      .references(() => rw.id, { onDelete: "restrict" }),
    no: varchar("no", { length: 10 }).notNull(),
    nama: varchar("nama", { length: 100 }).notNull(),
    aktif: boolean("aktif").notNull().default(true),
    urutan: integer("urutan"),
    dibuat_pada: timestamp("dibuat_pada", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
    diubah_pada: timestamp("diubah_pada", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("uq_rt_rw_no").on(table.rw_id, table.no),
    unique("uq_rt_id_rw").on(table.id, table.rw_id),
  ]
);
