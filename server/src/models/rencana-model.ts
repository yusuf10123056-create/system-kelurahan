import { t, type Static } from "elysia";
import type { RoleCode } from "../application/permissions";

export const RencanaQuery = t.Object({
  jenis: t.Optional(t.Union([t.Literal("PROGRAM_KERJA"), t.Literal("RENCANA_GIAT")])),
  status: t.Optional(t.String()),
  rw_id: t.Optional(t.String()),
  rt_id: t.Optional(t.String()),
  q: t.Optional(t.String()),
  mine: t.Optional(t.String()),
  all: t.Optional(t.String()),
  page: t.Optional(t.Numeric({ minimum: 1 })),
  size: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
});

export const RencanaIdParams = t.Object({
  id: t.String({ format: "uuid", error: "ID rencana tidak valid." }),
});

export const CreateRencanaBody = t.Object({
  jenis: t.Union([t.Literal("PROGRAM_KERJA"), t.Literal("RENCANA_GIAT")]),
  parent_id: t.Optional(t.Union([t.String(), t.Null()])),
  tahun: t.Numeric({
    minimum: 2000,
    maximum: 2100,
    error: "Tahun rencana harus antara 2000 sampai 2100.",
  }),
  nama: t.String({
    minLength: 1,
    maxLength: 255,
    error: "Nama rencana wajib diisi.",
  }),
  penanggung_jawab: t.String({
    minLength: 1,
    maxLength: 150,
    error: "Penanggung jawab wajib diisi.",
  }),
  anggaran: t.Numeric({
    minimum: 0,
    error: "Anggaran tidak boleh bernilai negatif.",
  }),
  lokasi_rw_id: t.Optional(t.Union([t.String(), t.Null()])),
  lokasi_rt_id: t.Optional(t.Union([t.String(), t.Null()])),
  lokasi_teks: t.Optional(t.String({ maxLength: 500 })),
  tgl_mulai: t.Optional(t.Union([t.String(), t.Null()])),
  tgl_selesai: t.Optional(t.Union([t.String(), t.Null()])),
});

export const UpdateRencanaBody = t.Object({
  parent_id: t.Optional(t.Union([t.String(), t.Null()])),
  tahun: t.Numeric({
    minimum: 2000,
    maximum: 2100,
    error: "Tahun rencana harus antara 2000 sampai 2100.",
  }),
  nama: t.String({
    minLength: 1,
    maxLength: 255,
    error: "Nama rencana wajib diisi.",
  }),
  penanggung_jawab: t.String({
    minLength: 1,
    maxLength: 150,
    error: "Penanggung jawab wajib diisi.",
  }),
  anggaran: t.Numeric({
    minimum: 0,
    error: "Anggaran tidak boleh bernilai negatif.",
  }),
  lokasi_rw_id: t.Optional(t.Union([t.String(), t.Null()])),
  lokasi_rt_id: t.Optional(t.Union([t.String(), t.Null()])),
  lokasi_teks: t.Optional(t.String({ maxLength: 500 })),
  tgl_mulai: t.Optional(t.Union([t.String(), t.Null()])),
  tgl_selesai: t.Optional(t.Union([t.String(), t.Null()])),
});

export const RencanaApproveBody = t.Object({
  catatan: t.Optional(t.String({ maxLength: 1000 })),
});

export const RencanaRejectBody = t.Object({
  catatan: t.String({
    minLength: 1,
    maxLength: 1000,
    error: "Catatan wajib diisi untuk keputusan ini.",
  }),
});

export type RencanaQuery = Static<typeof RencanaQuery>;
export type CreateRencanaBody = Static<typeof CreateRencanaBody>;
export type UpdateRencanaBody = Static<typeof UpdateRencanaBody>;
export type RencanaApproveBody = Static<typeof RencanaApproveBody>;
export type RencanaRejectBody = Static<typeof RencanaRejectBody>;

export type RencanaResponse = {
  id: string;
  jenis: "PROGRAM_KERJA" | "RENCANA_GIAT";
  parent_id: string | null;
  tahun: number;
  bidang_role_kode: RoleCode;
  bidang: string;
  nama: string;
  penanggung_jawab: string;
  anggaran: number;
  lokasi_rw_id: string | null;
  lokasi_rw_no: string | null;
  lokasi_rt_id: string | null;
  lokasi_rt_no: string | null;
  lokasi_teks: string;
  tgl_mulai: string | null;
  tgl_selesai: string | null;
  status: "DRAF" | "DIAJUKAN" | "DIVERIFIKASI" | "REVISI" | "DISETUJUI" | "DITOLAK";
  dibuat_oleh: string;
  dibuat_oleh_nama: string | null;
  dibuat_pada: string;
  diubah_pada: string;
};

export type RencanaRiwayatResponse = {
  id: string;
  rencana_id: string;
  dari_status: string;
  ke_status: string;
  oleh: string;
  catatan: string | null;
  waktu: string;
};

const BIDANG_LABEL: Record<string, string> = {
  KASI_PEM: "Pemerintahan",
  KASI_EKBANG: "Ekonomi & Pembangunan",
  KASI_KESOS: "Kesejahteraan Sosial",
  SEKEL: "Sekretariat",
  LURAH: "Pimpinan Kelurahan",
};

export function mapBidangLabel(roleKode: string): string {
  return BIDANG_LABEL[roleKode] ?? roleKode;
}
