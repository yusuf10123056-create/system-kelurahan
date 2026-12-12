import { t, type Static } from "elysia";
import type { rt, rw } from "../schema";

export const RwQuery = t.Object({
  q: t.Optional(t.String()),
  aktif: t.Optional(t.String()),
  all: t.Optional(t.String()),
  page: t.Optional(t.Numeric({ minimum: 1 })),
  size: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
});

export const RtQuery = t.Object({
  q: t.Optional(t.String()),
  rw_id: t.Optional(t.String()),
  aktif: t.Optional(t.String()),
  all: t.Optional(t.String()),
  page: t.Optional(t.Numeric({ minimum: 1 })),
  size: t.Optional(t.Numeric({ minimum: 1, maximum: 100 })),
});

export const RwIdParams = t.Object({
  id: t.String({ format: "uuid", error: "ID RW tidak valid." }),
});

export const RtIdParams = t.Object({
  id: t.String({ format: "uuid", error: "ID RT tidak valid." }),
});

export const CreateRwBody = t.Object({
  no: t.String({ minLength: 1, maxLength: 10, error: "Nomor RW wajib diisi." }),
  keterangan: t.Optional(t.String({ maxLength: 500 })),
});

export const UpdateRwBody = CreateRwBody;

export const ToggleWilayahStatusBody = t.Object({
  aktif: t.Boolean(),
});

export const CreateRtBody = t.Object({
  rw_id: t.String({ format: "uuid", error: "RW wajib dipilih." }),
  no: t.String({ minLength: 1, maxLength: 10, error: "Nomor RT wajib diisi." }),
});

export const UpdateRtBody = CreateRtBody;

export const BulkCreateRtBody = t.Object({
  rw_id: t.String({ format: "uuid", error: "RW wajib dipilih." }),
  jumlah: t.Numeric({
    minimum: 1,
    maximum: 30,
    error: "Jumlah RT harus antara 1 sampai 30.",
  }),
});

export type RwQuery = Static<typeof RwQuery>;
export type RtQuery = Static<typeof RtQuery>;
export type CreateRwBody = Static<typeof CreateRwBody>;
export type UpdateRwBody = Static<typeof UpdateRwBody>;
export type ToggleWilayahStatusBody = Static<typeof ToggleWilayahStatusBody>;
export type CreateRtBody = Static<typeof CreateRtBody>;
export type UpdateRtBody = Static<typeof UpdateRtBody>;
export type BulkCreateRtBody = Static<typeof BulkCreateRtBody>;

export type RwResponse = {
  id: string;
  no: string;
  nama: string;
  keterangan: string | null;
  aktif: boolean;
  urutan: number | null;
  rt_count: number;
  kk_count: number;
  used_count: number;
  dibuat_pada: string;
  diubah_pada: string;
};

export type RtResponse = {
  id: string;
  rw_id: string;
  no: string;
  nama: string;
  aktif: boolean;
  urutan: number | null;
  kk_count: number;
  used_count: number;
  dibuat_pada: string;
  diubah_pada: string;
};

export function toRwResponse(
  row: typeof rw.$inferSelect,
  counts?: { rt_count?: number; kk_count?: number; used_count?: number }
): RwResponse {
  return {
    id: row.id,
    no: row.no,
    nama: row.nama,
    keterangan: row.keterangan,
    aktif: row.aktif,
    urutan: row.urutan,
    rt_count: counts?.rt_count ?? 0,
    kk_count: counts?.kk_count ?? 0,
    used_count: counts?.used_count ?? counts?.rt_count ?? 0,
    dibuat_pada: row.dibuat_pada,
    diubah_pada: row.diubah_pada,
  };
}

export function toRtResponse(
  row: typeof rt.$inferSelect,
  counts?: { kk_count?: number; used_count?: number }
): RtResponse {
  return {
    id: row.id,
    rw_id: row.rw_id,
    no: row.no,
    nama: row.nama,
    aktif: row.aktif,
    urutan: row.urutan,
    kk_count: counts?.kk_count ?? 0,
    used_count: counts?.used_count ?? counts?.kk_count ?? 0,
    dibuat_pada: row.dibuat_pada,
    diubah_pada: row.diubah_pada,
  };
}
