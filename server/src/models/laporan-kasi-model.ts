import { t, type Static } from "elysia";
import type { RoleCode } from "../application/permissions";
import type { laporan } from "../schema";

export const LaporanKasiQuery = t.Object({
  role_kode: t.Optional(t.String()),
  seksi_id: t.Optional(t.String()),
  status: t.Optional(t.String()),
  q: t.Optional(t.String()),
  all: t.Optional(t.String()),
  page: t.Optional(t.Numeric({ minimum: 1 })),
  size: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
});

export const LaporanKasiIdParams = t.Object({
  id: t.String({ format: "uuid", error: "ID laporan tidak valid." }),
});

export const CreateLaporanBody = t.Object({
  jenis: t.String({
    minLength: 1,
    maxLength: 100,
    error: "Jenis laporan wajib diisi (maks 100 karakter).",
  }),
  periode: t.String({
    pattern: "^\\d{4}-\\d{2}$",
    error: "Periode harus berformat YYYY-MM.",
  }),
  ringkasan: t.String({
    minLength: 1,
    maxLength: 4000,
    error: "Ringkasan laporan wajib diisi.",
  }),
  file_url: t.Optional(t.Union([t.String(), t.Null()])),
});

export const KembalikanLaporanBody = t.Object({
  catatan_lurah: t.String({
    minLength: 1,
    maxLength: 2000,
    error: "Catatan Lurah wajib diisi saat mengembalikan laporan.",
  }),
});

export type LaporanKasiQuery = Static<typeof LaporanKasiQuery>;
export type CreateLaporanBody = Static<typeof CreateLaporanBody>;
export type KembalikanLaporanBody = Static<typeof KembalikanLaporanBody>;

export type LaporanKasiResponse = {
  id: string;
  seksi_id: RoleCode;
  role_kode: RoleCode;
  jenis: string;
  periode: string;
  ringkasan: string;
  file_url: string | null;
  status: "DRAF" | "DIKIRIM" | "DITERIMA" | "DIKEMBALIKAN";
  catatan_lurah: string | null;
  dibuat_pada: string;
  diubah_pada: string;
};

export function toLaporanKasiResponse(
  row: typeof laporan.$inferSelect
): LaporanKasiResponse {
  return {
    id: row.id,
    seksi_id: row.role_kode as RoleCode,
    role_kode: row.role_kode as RoleCode,
    jenis: row.jenis,
    periode: row.periode,
    ringkasan: row.ringkasan,
    file_url: row.file_url,
    status: row.status as LaporanKasiResponse["status"],
    catatan_lurah: row.catatan_lurah,
    dibuat_pada: row.dibuat_pada,
    diubah_pada: row.diubah_pada,
  };
}
