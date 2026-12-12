import { t, type Static } from "elysia";
import type { RoleCode } from "../application/permissions";
import type { suratKeluar } from "../schema";

export const SuratKeluarQuery = t.Object({
  q: t.Optional(t.String()),
  status: t.Optional(t.String()),
  all: t.Optional(t.String()),
  page: t.Optional(t.Numeric({ minimum: 1 })),
  size: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
});

export const SuratKeluarIdParams = t.Object({
  id: t.String({ format: "uuid", error: "ID surat keluar tidak valid." }),
});

export const CreateSuratKeluarBody = t.Object({
  nomor_surat: t.String({
    minLength: 1,
    maxLength: 120,
    error: "Nomor surat wajib diisi.",
  }),
  pembuat_seksi: t.Union(
    [
      t.Literal("SEKEL"),
      t.Literal("KASI_PEM"),
      t.Literal("KASI_EKBANG"),
      t.Literal("KASI_KESOS"),
    ],
    { error: "Pembuat seksi tidak valid." }
  ),
  tujuan_instansi: t.String({
    minLength: 1,
    maxLength: 200,
    error: "Tujuan instansi wajib diisi.",
  }),
  perihal: t.String({
    minLength: 1,
    maxLength: 2000,
    error: "Perihal surat wajib diisi.",
  }),
  sifat: t.Union(
    [
      t.Literal("BIASA"),
      t.Literal("PENTING"),
      t.Literal("SEGERA"),
      t.Literal("RAHASIA"),
    ],
    { error: "Sifat surat tidak valid." }
  ),
});

export type SuratKeluarQuery = Static<typeof SuratKeluarQuery>;
export type CreateSuratKeluarBody = Static<typeof CreateSuratKeluarBody>;

export type SuratKeluarResponse = {
  id: string;
  tahun: number;
  nomor_urut: number;
  no_agenda: string;
  nomor_surat: string;
  tanggal: string;
  tujuan_instansi: string;
  perihal: string;
  sifat: "BIASA" | "PENTING" | "SEGERA" | "RAHASIA";
  pembuat_seksi: RoleCode;
  file_url: string | null;
  status:
    | "DRAF"
    | "MENUNGGU_PERSETUJUAN"
    | "DISETUJUI"
    | "TERKIRIM"
    | "DITOLAK";
  dibuat_pada: string;
  diubah_pada: string;
};

export function toSuratKeluarResponse(
  row: typeof suratKeluar.$inferSelect
): SuratKeluarResponse {
  return {
    id: row.id,
    tahun: row.tahun,
    nomor_urut: row.nomor_urut,
    no_agenda: row.no_agenda,
    nomor_surat: row.nomor_surat,
    tanggal: row.tanggal,
    tujuan_instansi: row.tujuan_instansi,
    perihal: row.perihal,
    sifat: row.sifat as SuratKeluarResponse["sifat"],
    pembuat_seksi: row.pembuat_role_kode as RoleCode,
    file_url: row.file_url,
    status: row.status as SuratKeluarResponse["status"],
    dibuat_pada: row.dibuat_pada,
    diubah_pada: row.diubah_pada,
  };
}
